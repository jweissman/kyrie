import { expect, test } from 'bun:test';
import { HallBurnt } from '../../web/arenas/hall/hall-burnt';
import { HallRats } from '../../web/arenas/hall/hall-rats';
import { EffectPlan } from '../../web/effects/effect-plan';
import { FireLeft } from '../../web/effects/spells/fire-left';
import { Flame } from '../../web/effects/spells/flame';
import { FlameShape } from '../../web/effects/spells/flame-shape';
import { substances } from '../../web/effects/substances';

// Every fire there is is the one fire (OR-14413, DR-749): in a brazier, in the soot, and on whoever burns.
const fire = { wide: 0.4, high: 1, t: 3 };
const held = { at: [5, 5] as const, up: 0 };

test('a long fire has more tongues than a small one, and not wider ones', () => {
  expect(FlameShape.tongues({ wide: 0.1, high: 0.6 })).toBe(1);
  expect(FlameShape.tongues({ wide: 2, high: 0.5 })).toBe(21);
});
test('what it is seen in is as far as its top is carried, whichever way over the floor', () => {
  const [l, , r, u] = Flame.at('a', held, fire).box, blown = Flame.at('a', held, { ...fire, lean: [-0.5, -0.3] }).box;
  expect(blown[0]).toBeCloseTo(l - 0.5);
  expect(blown[2]).toBe(r);
  expect(blown[3]).toBeCloseTo(u + 0.3);
});
test('a flame that stands in a bowl is seen as far down as its foot goes', () => {
  const flat = Flame.at('a', held, fire).box, sunk = Flame.at('a', held, { ...fire, foot: -0.3 }).box;
  expect(sunk[1]).toBeCloseTo(flat[1] - 0.3);
  expect(sunk[3]).toBe(flat[3]);
});
test('a brazier, the soot of a burst and whoever burns are all drawn by it', () => {
  const rats = new HallRats();
  rats.told(new Float32Array([1, 5, 5, 0, 0]));
  rats.all.get(1)!.alight = 900;
  const burns = HallBurnt.pieces(rats.all, false, [0, 0, 20, 20]);
  const soot = FireLeft.hearth('b', 1, { to: [5, 5], far: 2, t: 1 });
  expect([...burns, ...soot].map(p => p.of)).toEqual(['flame', 'flame']);
  expect(substances.fire!.flames).toBeDefined();
});
test('a brazier costs its flames and what lies and goes up with them: three pictures, and no more', () => {
  const cells = EffectPlan.cells([{ key: 'f', at: [5, 5], substance: 'fire', shape: 'ball', size: 0.5 }],
    { x: 0, y: 0, scale: 40, wide: 800, tall: 600 }, 2);
  expect(cells.flatMap(c => c.layers.map(l => l.name))).toEqual(['smoke', 'coals', 'fire']);
});
