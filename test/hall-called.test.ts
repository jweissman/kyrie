import { expect, test } from 'bun:test';
import { Signatures, signatureNames, type SignatureName } from '../src/rules/signatures';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallRun } from '../src/survival/hall-run';
import type { Hand, Place, Receipt } from '../src/survival/hall-types';
import { ArenaGround } from '../web/arenas/arena-ground';
import { HallRoom } from '../web/arenas/hall/hall-room';

// A signature that is chosen and kept, and the great spells (DR-741, OR-14379).
const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size });
const { start } = HallRoom;
type Fills = { signature: { fills(by: number, level: number): void } };
// A run at a level, with its signature and rats where they are put, and as full as it can be.
const run = (level: number, at: readonly Place[], signature?: SignatureName): HallRun => {
  const one = new HallRun('one', ground, HallRoom);
  one.resumes({ tick: 30, at: start, level, got: 0, spells: [], found: [], gold: [], things: [], whole: true,
    charms: { ...signature && { signature } }, foes: at.map(([x, y], n) => ['zombie', false, n, start[0] + x, start[1] + y, 400] as const) });
  (one as unknown as Fills).signature.fills(1e6, level);
  return one;
};
const goes = (one: HallRun, hand: Hand, seconds: number): Receipt[] => {
  const all = [...one.on(start, hand)];
  for (let i = 0; i < seconds * HallClock.ticks; i++) { all.push(...one.on(start)); }
  return all;
};
const to: Place = [start[0] + 6, start[1]];
const bursts = (all: readonly Receipt[]): Extract<Receipt, { kind: 'bursts' }>[] => all.filter(r => r.kind === 'bursts');
const told = (all: readonly Receipt[], ability: string): Map<string, number> => {
  const by = new Map<string, number>();
  for (const r of all) { if (r.kind === 'touches' && r.ability === ability) { by.set(r.who, (by.get(r.who) ?? 0) + 1); } }
  return by;
};
test('the three Fireballs are three: one is wide, one is a string of small ones, and one tells again and again', () => {
  const near: Place[] = [[6, 0], [6, 1]], all = (s: SignatureName): Receipt[] => goes(run(9, near, s), { signs: to },
    3);
  const [vast, string, stays] = signatureNames.map(all) as [Receipt[], Receipt[], Receipt[]];
  expect([bursts(vast), bursts(string), bursts(stays)].map(b => b.length)).toEqual([1, 9, 1]);
  expect(bursts(vast)[0]!.far).toBeGreaterThan(2 * bursts(string)[0]!.far);
  expect(new Set(bursts(string).map(b => b.tick)).size).toBe(9);
  expect([Math.max(...told(vast, 'fireball').values()), Math.max(...told(stays, 'fireball').values()) >= 4]).toEqual([1, true]);
});
test('no missile of the first signature goes with the one that was chosen, and it costs one ring', () => {
  const one = run(9, [[6, 0]], 'vast'), all = one.on(start, { signs: to });
  expect(all.filter(r => r.kind === 'looses' && r.toward)).toEqual([]);
  expect(all.find(r => r.kind === 'signs')).toMatchObject({ what: 'vast' });
  expect([one.standing.ready, one.standing.great!.part > 0.7, one.standing.great!.part < 1]).toEqual([1, true, true]);
});
test('the key held lets go the greatest spell there is at that level, for all that there is, and the signature where the second ring is not full', () => {
  const what = (level: number): unknown => {
    const all = run(level, [[6, 0]], 'vast').on(start, { signs: to, great: true });
    return all.flatMap(r => r.kind === 'signs' ? [r.what] : [])[0];
  };
  expect([6, 7, 16, 17].map(what)).toEqual(['vast', 'wall_of_fire', 'wall_of_fire', 'meteor_swarm']);
  const one = run(9, [[6, 0]], 'vast');
  one.on(start, { signs: to, great: true });
  expect(one.standing.ready).toBeLessThan(0.1);
});
test('the wall stands in a ring, and burns whoever comes through it and nobody who is within or without', () => {
  const held = run(9, [[5, 0], [2.5, 0], [0, 8]]);
  for (const foe of held.fight.foes) { foe.slow = 0; }
  const by = told(goes(held, { signs: to, great: true }, 2), 'wall_of_fire');
  expect([...by.keys()]).toEqual([held.fight.foes[0]!.fighter.id]);
});
test('the meteors come down upon several crowds, one after another, and throw them', () => {
  const crowd = ([x, y]: Place): Place[] => [[x, y], [x + 0.8, y], [x, y + 0.8]];
  const all = goes(run(17, [[6, 0], [-6, 0], [0, 7]].flatMap(c => crowd(c as unknown as Place))), { signs: to,
    great: true }, 3);
  const down = bursts(all);
  expect([down.length, new Set(down.map(b => b.at.join())).size, new Set(down.map(b => b.tick)).size]).toEqual([4, 4,
    4]);
  expect(all.some(r => r.kind === 'flies')).toBe(true);
});
test('a signature is offered as the first virtue has been chosen, and never again', () => {
  const one = new HallRun('one', ground, HallRoom), { fighter } = one.fight.player;
  while (one.level < Signatures.chosen) {
    Object.assign(one, { got: one.needs, next: 0 });
    one.on(start, one.offers ? { takes: 0 } : {});
    fighter.hp = fighter.maxHp;
  }
  one.on(start, { takes: 0 });
  expect(one.offers?.signatures).toEqual([...signatureNames]);
  expect(HallLessons.told(one.offers!).every(c => c.says.split(' ').length <= 8)).toBe(true);
  expect(one.on(start, { takes: 2 })).toMatchObject([{ kind: 'keeps', signature: 'stays' }]);
  expect([one.offers, one.pack.creature.state.charms?.signature]).toEqual([undefined, 'stays']);
});
test('no great spell comes before the books have it', () => {
  expect([Signatures.comes(7), Signatures.comes(8), Signatures.comes(17)]).toEqual(['wall_of_fire', undefined, 'meteor_swarm']);
  expect(HallCast.missiles(1)).toBeGreaterThan(0);
});
