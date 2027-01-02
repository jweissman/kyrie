import { expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallNames } from '../src/survival/hall-names';
import { HallRules as Book } from '../src/survival/hall-rules';
import { HallRun } from '../src/survival/hall-run';
import type { Harms, Place, Receipt } from '../src/survival/hall-types';
import { HallBlowsSeen } from '../web/arenas/hall/hall-blows-seen';
import { HallPlay } from '../web/arenas/hall/hall-play';
import { HallRats } from '../web/arenas/hall/hall-rats';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { HallRules, type Far } from '../web/arenas/hall/hall-rules';
import type { Said, Told } from '../web/arenas/hall/hall-told';

// The one record of a blow (OR-14333), which whoever draws one needs nothing besides.
const floor = HallRoom.room(), ground = HallRoom.ground(floor);
const about = (tick: number): Place => [30 + 4 * Math.cos(tick / 25), 20 + 4 * Math.sin(tick / 25)];
// stands: where they stay, for one who is to be bitten.
const told = (key: string, ticks: number, stands?: Place): Receipt[] => {
  const run = new HallRun(key, ground, floor), out: Receipt[] = [];
  for (let i = 0; i < ticks && !run.over; i++) {
    for (const r of run.on(stands ?? about(run.fight.tick), run.offers && { takes: 0 })) { out.push(r); }
  }
  return out;
};
const harms = (all: readonly Receipt[]): (Harms & { tick: number })[] => all.filter(r => r.kind === 'harms');

test('each blow that does harm is told once: on whom, with what, how much of what they had, and whether it killed', () => {
  const all = [...['b', 'c'].flatMap(key => told(key, 1500)),
    ...['a', 'd'].flatMap(key => told(key, 1500, floor.start))], blows = harms(all);
  const said = all.flatMap(r => r.kind === 'rules' && r.event.type === 'damage' && r.event.amount ? [r.event] : []);
  expect(blows.map(b => [b.who, b.by, b.harm])).toEqual(said.map(e => [e.target, e.actor, e.amount]));
  expect(blows.length).toBeGreaterThan(80);
  for (const { harm, had, most, who } of blows) {
    expect(harm).toBeWithin(1, had + 1);
    if (who !== HallNames.you) { expect(had).toBeLessThanOrEqual(most); }
  }
  expect(blows.filter(b => b.kills).map(b => b.who)).toEqual(all.flatMap(r => r.kind === 'falls' ? [r.who] : []));
  expect(new Set(blows.map(b => b.with))).toContain('magic_missile');
  expect(blows.some(b => b.who === HallNames.you && b.with === 'melee')).toBe(true);
});
test('whoever plays is not felled by one blow with nothing lost before it, and is by the next', () => {
  const { fighter: you } = HallCast.you([0, 0]), { fighter: ogre } = HallCast.comes('ogre', 2, [1, 0]);
  const rules = new Book('one', [you, ogre]);
  const struck = (): string[] => {
    for (let n = 0, { hp } = you; n < 99 && you.hp === hp; n++) { rules.does(ogre, 'melee', you.id, `${hp}:${n}`); }
    return rules.taken().filter(e => e.type === 'death' || (e.type === 'damage' && e.amount > 0)).map(e => e.type);
  };
  expect([struck(), you.hp]).toEqual([['damage'], 1]);
  expect([struck(), you.hp]).toEqual([['damage', 'death'], 0]);
});
test('a blow has the way that it went, a length of one, and a wound has none', () => {
  const blows = ['a', 'b', 'c', 'd', 'e'].flatMap(key => harms(told(key, 1500)));
  for (const { way, with: what, bolt } of blows) {
    if (what === HallNames.wound || what === 'burning') { expect(way).toBeUndefined(); continue; }
    expect(Math.hypot(...way!)).toBeCloseTo(1);
    expect(bolt !== undefined).toBe(what === 'magic_missile');
  }
});

// The rules by the page's side, answering at once.
class Near implements Far {
  onmessage: ((e: MessageEvent<Said>) => void) | null = null;
  private run?: HallRun;
  postMessage(said: Told): void {
    if ('key' in said) { this.run = new HallRun(said.key, ground, floor); this.says({ ready: this.run.standing }); return; }
    if (!('trod' in said)) { return; }
    const run = this.run!, receipts = said.trod.flatMap(({ at, ...hand }) => run.on(at, hand));
    this.says({ receipts, you: run.standing, rats: Float32Array.from(run.fight.foes.flatMap(HallRats.telling)) });
  }
  private says(data: Said): void { this.onmessage!({ data } as MessageEvent<Said>); }
}
test('the blow of a bolt is seen as the bolt comes there, and of a volley one is the last', () => {
  const play = new HallPlay(new HallRules(new Near(), 'a'), floor), seen = new Set<number>();
  let fell = 0, last = 0, others = 0;
  for (let i = 0; i < 3000 && !play.over; i++) {
    const turn = i / 50;
    play.on(16, { asked: [], heading: [Math.cos(turn), Math.sin(turn)] });
    // Of the charms one that leaves every missile to strike whom it meets, and nobody beside them.
    if (play.offers) { play.takes(Math.max(0, play.offers.slots?.findIndex(s => s.charm === 'fork') ?? 0)); }
    for (const blow of play.blows.all.filter(b => !seen.has(b.id))) {
      seen.add(blow.id);
      expect(blow.hard).toBeWithin(0.001, 1.001);
      expect(blow.share).toBeLessThanOrEqual(blow.hard + 1e-9);
      if (blow.with !== 'magic_missile') { expect(blow.last).toBe(false); continue; }
      expect(play.bolts.broken.some(b => b.since === 0)).toBe(true);
      if (blow.last) { last++; } else { others++; }
      if (blow.kills) { fell++; }
    }
  }
  expect([fell > 10, last > 10, others > 0]).toEqual([true, true, true]);
});
test('a blow is kept for a while and then no more', () => {
  const blows = new HallBlowsSeen();
  blows.add({ kind: 'harms', who: 'ogre-3', by: 'you', with: 'web', harm: 4, had: 8, most: 40, kills: false }, [3, 4]);
  blows.on(100);
  expect(blows.all).toEqual([{ id: 1, who: 'ogre-3', at: [3, 4], way: [0, 0], with: 'web', harm: 4, hard: 0.5, share: 0.1,
    kills: false, last: false, since: 100 }]);
  blows.on(1500);
  expect(blows.all).toEqual([]);
});
