import { expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallSpace } from '../src/survival/hall-space';
import { HallSparks } from '../src/survival/hall-sparks';
import type { Ground, Place, Receipt } from '../src/survival/hall-types';

// What makes a hall quick (OR-14292): rats that crouch and dart, and gold that comes in quicker as it nears.
const ground: Ground = { stood: at => at, clear: () => true };
const darted = (aside: number): { said: Receipt[]; steps: number[] } => {
  const you = HallCast.you([0, 0]), rat = HallCast.foe(1, [5, 0]), said: Receipt[] = [], steps: number[] = [];
  const fight = new HallFight('one', ground, you, { foes: [{ ...rat, lane: [0, 0] }], slots: [] });
  you.fighter.maxHp = you.fighter.hp = 900;
  for (let i = 0; i < 12 * HallClock.ticks; i++) {
    const was = fight.foes[0]!.at, far = HallSpace.far(was, you.at);
    // Kept at arm's length of it, so that it has room to spring; and a step aside once it crouches.
    const at: Place = [was[0] - Math.max(4, Math.min(5, far)), said.some(r => r.kind === 'crouches') ? aside : 0];
    for (const r of fight.on(at)) { said.push(r); }
    steps.push(HallSpace.far(was, fight.foes[0]!.at));
  }
  return { said, steps };
};
test('a rat crouches still for a moment before it darts, and then goes quicker than whoever plays', () => {
  const { said, steps } = darted(0), tick = said.find(r => r.kind === 'crouches')!.tick;
  expect(steps.slice(tick + 1, tick + 7).every(s => s === 0)).toBe(true);
  expect(Math.max(...steps) * HallClock.ticks).toBeGreaterThan(HallCast.mage.pace * 1.4);
});
test('gold goes quicker the longer it has come, and never slower than whoever plays for long', () => {
  const goes = [0, 0.1, 0.3, 0.6, 2].map(HallSparks.goes.bind(HallSparks));
  expect(goes).toEqual([...goes].sort((a, b) => a - b));
  expect([goes[0]! < HallCast.mage.pace, goes[2]! > 2 * HallCast.mage.pace]).toEqual([true, true]);
});
test('all the gold in view comes in when it is called, and none beyond', () => {
  const sparks = new HallSparks(ground, () => undefined);
  for (const at of [[9, 0], [0, 8], [30, 0]] as Place[]) { sparks.leaves(at, 1); }
  sparks.calls([0, 0], [14, 10]);
  expect(sparks.lying.map(s => !!s.comes)).toEqual([true, true, false]);
});
