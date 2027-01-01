import { expect, test } from 'bun:test';
import { Effects } from '../src/effects';
import { virtueNames, type VirtueName } from '../src/rules/virtues';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallRun } from '../src/survival/hall-run';
import type { Body, Place, Receipt } from '../src/survival/hall-types';
import { HallVirtues } from '../src/survival/hall-virtues';
import { ArenaGround } from '../web/arenas/arena-ground';
import { HallRoom } from '../web/arenas/hall/hall-room';

// A virtue leans the whole of a run (DR-737, OR-14370): it rewards one thing that is done, brings something with it,
// and changes the signature.
const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size });
const { start } = HallRoom;
// What one gathers by some seconds of it, with so many foes at hand, hurt in every second or not.
const gathered = (virtue: VirtueName, { goes = false, many = 0, hurt = false } = {}): [number, string | undefined] => {
  const player = HallCast.you([0, 0]), foes = Array.from({ length: many }, (_, n): Body => HallCast.foe(n, [1, 0]));
  let stands: string | undefined;
  const all = new HallVirtues({ player, foes: () => foes, stands: gives => { stands = gives; } });
  all.holds([virtue]);
  for (let tick = 1; tick <= 8 * HallClock.ticks; tick++) {
    if (hurt && tick % HallClock.ticks === 0) { player.fighter.hp--; }
    all.on(tick, goes);
  }
  return [Number(all.leant[0]!.part.toFixed(1)), stands];
};
test('each gathers by what it rewards and by nothing else, and the last of its conditions stands when it is full', () => {
  expect([gathered('tree'), gathered('tree', { goes: true })]).toEqual([[1, 'rooted'], [0, undefined]]);
  expect([gathered('moon', { goes: true }), gathered('moon')]).toEqual([[1, 'veiled'], [0, undefined]]);
  expect([gathered('sword', { many: 5 }), gathered('sword')]).toEqual([[1, 'white_hot'], [0, undefined]]);
  expect([gathered('eye'), gathered('eye', { hurt: true })[0] < 0.6]).toEqual([[1, 'seeing_through'], true]);
});
test('who goes unharmed by the eye foresees the next blow, which does nothing, and begins again after it', () => {
  const player = HallCast.you([0, 0]), all = new HallVirtues({ player, foes: () => [],
    stands: () => { /* As it is. */ } });
  all.holds(['eye']);
  const goes = (from: number, to: number): void => { for (let tick = from; tick < to; tick++) { all.on(tick, true); } };
  goes(1, 120);
  expect(player.wards).toBeUndefined();
  goes(120, 180);
  expect(player.wards).toBe(1);
  player.wards = 0;
  goes(180, 181);
  expect([player.wards, all.leant[0]!.part]).toEqual([0, 0.25]);
  goes(181, 320);
  expect(player.wards).toBe(1);
});
test('what it is worth is the rules\' own, and each step is worth more than the one before', () => {
  const worth = (id: string): number => {
    const { bonusSpellDamage: harm = 0, extraAttacksPerTurn: often = 0, concealment: veil = 0, reduces } =
      Effects.status(id).modifiers;
    return harm + often * 10 + veil + (reduces?.amount ?? 0);
  };
  for (const name of virtueNames) {
    const [less, more] = HallVirtues.all[name].gives.map(worth) as [number, number];
    expect(less).toBeGreaterThan(0);
    expect(more).toBeGreaterThan(less);
    expect(HallLessons.virtues[name].says.split(' ').length).toBeLessThanOrEqual(9);
  }
});
const risen = (level: number): HallRun => {
  const run = new HallRun('one', ground, HallRoom), { fighter } = run.fight.player;
  while (run.level < level) {
    Object.assign(run, { got: run.needs, next: 0 });
    run.on(start, run.offers ? { takes: 0 } : {});
    fighter.hp = fighter.maxHp;
  }
  return run;
};
test('the fifth level offers three, and the fifteenth those that one has not; what is taken stands there at once', () => {
  const run = risen(5), { offers } = run;
  expect([offers!.spells, offers!.virtues!.length]).toEqual([[], 3]);
  const [told] = run.on(start, { takes: 1 }), first = offers!.virtues![1]!;
  expect([told, !!run.offers?.signatures, run.standing.leant]).toMatchObject([{ kind: 'leans', virtue: first }, true,
    [{ virtue: first, part: 0 }]]);
  const later = risen(15).offers!.virtues!;
  expect([later.length, later.includes(offers!.virtues![0]!)]).toEqual([3, false]);
});
// A run that leans by one virtue, with a ring of rats about it and the signature full.
const leaning = (virtue: VirtueName): HallRun => {
  const run = new HallRun('one', ground, HallRoom);
  run.resumes({ tick: 30, at: start, level: 15, got: 0, spells: [], found: [], gold: [], things: [], whole: true,
    charms: { virtues: [virtue] }, foes: Array.from({ length: 8 }, (_, n) =>
      ['rat', false, n, start[0] + 4.5 * Math.cos(n), start[1] + 4.5 * Math.sin(n), 200] as const) });
  (run as unknown as { signature: { fills(by: number, level: number): void } }).signature.fills(1e6, 15);
  return run;
};
const signed = (virtue: VirtueName): { run: HallRun; all: readonly Receipt[] } => {
  const run = leaning(virtue), to: Place = [start[0] + 5, start[1]];
  run.on(start);
  return { run, all: run.on(start, { signs: to }) };
};
test('the signature is another with each: thrown wider, all one way, one for each of them, or all gathered at once', () => {
  const sent = (all: readonly Receipt[]): Extract<Receipt, { kind: 'looses' }>[] =>
    all.filter(r => r.kind === 'looses').filter(r => r.by !== 'double').slice(-36);
  const ways = (v: VirtueName): number[] => sent(signed(v).all)
    .flatMap(r => r.toward ? [Math.abs(Math.atan2(r.toward[1], r.toward[0]))] : []);
  expect([Math.max(...ways('tree')) > 3, Math.max(...ways('sword')) < 0.6]).toEqual([true, true]);
  expect(new Set(sent(signed('eye').all).flatMap(r => r.to ?? [])).size).toBe(8);
  const flung = (v: VirtueName): number => signed(v).all.filter(r => r.kind === 'flies').length;
  expect([flung('tree'), flung('moon')]).toEqual([8, 0]);
  const { run } = signed('moon');
  run.on(start);
  expect([run.standing.leant, run.fight.player.fighter.statuses.some(s => s.id === 'veiled')])
    .toEqual([[{ virtue: 'moon', part: 1 }], true]);
});
