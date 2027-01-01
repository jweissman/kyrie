import { expect, test } from 'bun:test';
import type { Harms } from '../../src/survival/hall-types';
import { HallBlowsSeen } from '../../web/arenas/hall/hall-blows-seen';
import { HallEyes } from '../../web/arenas/hall/hall-eyes';
import { HallFeel } from '../../web/arenas/hall/hall-feel';
import type { Rat } from '../../web/arenas/hall/hall-rats';

// What whoever plays does and takes is felt (OR-14332), each as a function of how long since and of nothing else.
const felt = (feels: (feel: HallFeel) => void, ms = 16): HallFeel => {
  const feel = new HallFeel();
  feels(feel);
  feel.on(ms);
  return feel;
};
const bitten = (harm: number): Harms => ({ kind: 'harms', who: 'you', by: 'rat-1', with: 'melee', way: [1, 0], harm,
  had: 10, most: 10, kills: false });
const signed = (feel: HallFeel): void => { feel.told({ kind: 'signs', at: [9, 5] }, [5, 5]); };

test('the ring let go pushes the view back from where it went, holds the foes three frames, and goes out over the floor', () => {
  const feel = felt(signed), [x, y] = feel.pushes(false);
  expect([x < -5, Math.abs(y)]).toEqual([true, 0]);
  expect(feel.held).toBe(true);
  const wide = [feel.rings([5, 5], false)[0]!.wide];
  feel.on(100);
  wide.push(feel.rings([5, 5], false)[0]!.wide);
  expect([wide[1]! > wide[0]! + 1, feel.held]).toEqual([true, false]);
  feel.on(500);
  expect([feel.pushes(false), feel.rings([5, 5], false), feel.marks([5, 5])]).toEqual([[0, 0], [], []]);
});
test('a blow pushes the view the way that it went, the further the harder it was, and a wound does not', () => {
  const blows = new HallBlowsSeen();
  const [light, hard] = [1, 8].map(n => felt(f => { f.hurt(blows.add(bitten(n), [0, 0])); }).pushes(false)[0]);
  expect([light! > 0, hard! > light! * 1.5]).toEqual([true, true]);
  const wound = { ...bitten(1), way: undefined };
  expect(felt(f => { f.hurt(blows.add(wound, [0, 0])); }).pushes(false)).toEqual([0, 0]);
});
test('much gold that comes together holds the ring wide, and never beats', () => {
  const feel = felt(f => { f.gold(); }), parts: number[] = [];
  for (let i = 0; i < 20; i++) { feel.gold(); feel.on(16); parts.push(feel.part('gold')); }
  const last = parts.slice(6);
  expect(Math.max(...last) - Math.min(...last)).toBeLessThan(0.05);
  expect(Math.min(...last)).toBeGreaterThan(0.2);
});
test('for whoever asks for less motion nothing is pushed, and no ring goes out', () => {
  const feel = felt(signed);
  expect([feel.pushes(true), feel.rings([5, 5], true), feel.marks([5, 5]).length]).toEqual([[0, 0], [], 1]);
});
test('a foe is lighter the nearer it is, and lightest as it gathers itself to bite; and its eyes are larger', () => {
  const one = (more: Partial<Rat>): Rat => ({ kind: 'rat', was: [0, 0], at: [0, 0], since: 0, facing: 0, gone: 0,
    stood: 0, ...more });
  const [far, near, gathers] = [HallEyes.pale(one({}), [14, 0]), HallEyes.pale(one({}), [2, 0]),
    HallEyes.pale(one({ crouches: 100 }), [2, 0])];
  expect([far > 0.1, near > far * 1.5, gathers > near + 0.2, gathers < 0.9]).toEqual([true, true, true, true]);
  const eyes = (rat: Rat): number => HallEyes.of(new Map([[1, rat]]), [[-9, -9], [9, 9]], false)[0]!.wide;
  expect(eyes(one({ crouches: 100 }))).toBeGreaterThan(eyes(one({})) * 1.5);
  expect(HallEyes.pale(one({ dead: 900 }), [2, 0])).toBe(0);
});
