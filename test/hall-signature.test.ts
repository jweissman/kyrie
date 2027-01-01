import { expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallRun } from '../src/survival/hall-run';
import { HallSignature } from '../src/survival/hall-signature';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Place, Receipt } from '../src/survival/hall-types';
import { ArenaGround } from '../web/arenas/arena-ground';
import { HallRoom } from '../web/arenas/hall/hall-room';

// What is let go by the hand, and is worth waiting for (OR-14293).
const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size });
test('it fills by what falls and what is gathered, is held when it is full, and no second one is', () => {
  const sign = new HallSignature(), needs = HallSignature.needs(1);
  sign.fills(needs / 2, 1);
  expect(sign.part(1)).toBe(0.5);
  sign.fills(needs * 5, 1);
  expect(sign.part(1)).toBe(1);
  sign.rises(2);
  expect(sign.part(2)).toBe(1);
  sign.spends(2);
  expect(sign.part(2)).toBe(0);
});
test('whoever has mastered it holds two, and has one left when the first is let go', () => {
  const sign = new HallSignature(), needs = HallSignature.needs(21);
  sign.holds = 2;
  sign.fills(needs * 5, 21);
  sign.rises(22);
  expect(sign.part(22)).toBe(2);
  sign.spends(22);
  expect(sign.part(22)).toBe(1);
});
test('nothing fills it while nobody falls, and it does not go off before it is full', () => {
  const run = new HallRun('one', ground, HallRoom), all: Receipt[] = [];
  run.fight.player.wards = 1e6;
  run.fight.player.fighter.statuses.push({ id: 'paralyzed', remaining: 1e6 });
  for (let i = 0; i < 20 * HallClock.ticks; i++) {
    for (const r of run.on(HallRoom.start, { signs: [0, 0] })) { all.push(r); }
  }
  expect([run.standing.ready, all.filter(r => r.kind === 'signs')]).toEqual([0, []]);
});
test('let go, it empties, fells what is about, and is not filled by that', () => {
  const run = new HallRun('one', ground, HallRoom);
  run.fight.player.wards = 1e6;
  let ticks = 0;
  // Held until somebody is near, for it reaches eleven squares, and a tick or two are no time to cross them.
  const near = (): boolean => run.fight.foes.some(f => HallSpace.far(f.at, HallRoom.start) < 4);
  while ((run.standing.ready < 1 || !near()) && ticks++ < 60 * HallClock.ticks) {
    run.on(HallRoom.start, run.offers && { takes: 0 });
  }
  const before = run.fell, said = run.on(HallRoom.start, { signs: [0, 0] });
  expect(said.filter(r => r.kind === 'signs')).toHaveLength(1);
  // A spark may have come in the same tick.
  expect(run.standing.ready).toBeLessThan(0.1);
  for (let i = 0; i < 10; i++) { run.on(HallRoom.start); }
  expect(run.fell).toBeGreaterThan(before);
});
// The owner saw thirty-six go out of which three to nine met anybody (DR-743).
test('of its missiles nine in ten strike somebody at the least, early in a run and late', () => {
  const kinds = ['rat', 'goblin', 'wolf', 'rat', 'zombie', 'rat', 'gnoll', 'rat', 'goblin', 'rat', 'ogre'] as const;
  let [up, struck] = [0, 0];
  for (const [level, many] of [[5, 9], [5, 20], [16, 24], [16, 44]] as const) {
    const foes = Array.from({ length: many }, (_, n): Body => {
      const far = 1.8 + n * 0.618 % 1 * 7, at: Place = [far * Math.cos(n * 2.4), far * Math.sin(n * 2.4)];
      return HallCast.comes(kinds[n % kinds.length]!, n, at);
    });
    const signature = { ...HallCast.spells().signature, times: HallCast.missiles(level),
      many: HallSignature.many(level) };
    const fight = new HallFight(`${level}/${many}`, { stood: at => at, clear: () => true }, { ...HallCast.you([0, 0]),
      wards: 1e6 }, { foes, slots: [], signature });
    for (let i = 0; i < 40; i++) {
      for (const r of fight.on([0, 0], i ? {} : { signs: [1, 0] })) {
        if (r.kind === 'soars') { up += r.bolts.length; }
        if (r.kind === 'lands') { struck++; }
      }
    }
  }
  expect(up).toBe(9 + 11 + 22 + 22);
  expect(struck / up).toBeGreaterThanOrEqual(0.9);
});
