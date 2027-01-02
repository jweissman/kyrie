import { expect, test } from 'bun:test';
import { HallBurnt } from '../../web/arenas/hall/hall-burnt';
import { HallJets } from '../../web/arenas/hall/hall-jets';
import { HallRats } from '../../web/arenas/hall/hall-rats';
import { EffectPlan } from '../../web/effects/effect-plan';
import { BurningHands, type Aimed } from '../../web/effects/spells/burning-hands';
import { FireBurst } from '../../web/effects/spells/fire-burst';
import { FireLeft } from '../../web/effects/spells/fire-left';
import { FireParts } from '../../web/effects/spells/fire-parts';
import { Flame } from '../../web/effects/spells/flame';
import { flame } from '../../web/effects/spells/flame-body';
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
  expect(blown[0]).toBeCloseTo(l - 0.55);
  expect(blown[2]).toBe(r);
  expect(blown[3]).toBeCloseTo(u + 0.33);
});
test('the farthest of its tongues is within its box however far it leans, and nothing of it is at the border', () => {
  const { is } = FlameShape, out: unknown[] = [];
  for (const [wide, high] of [[0.1, 0.6], [0.5, 3.4], [2, 0.5]] as const) {
    for (const lean of [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5], [1.1, -1.1]] as const) {
      const [l, d, r, u] = FlameShape.within({ wide, high, lean, sparks: 0 });
      for (let up = 0; up <= is.tongues; up += is.tongues / 8) {
        const by = FlameShape.carried(up), [x, y] = [lean[0] * by, up * high - lean[1] * by];
        const aside = Math.min(x - wide - l, r - x - wide) / high;
        if (aside < 0.4 || y < d || y > u - 0.04 * high) { out.push([wide, lean, up]); }
      }
    }
  }
  expect(out).toEqual([]);
  expect(flame).toContain('* within(at, W, H, turned);');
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
test('flames out of a hand that is turned fast are torn, and no length of them is drawn across the turn', () => {
  const far = 4, aimed: Aimed[] = [];
  for (let aim = 0, n = 0; n < 36; n++) {
    aim += ((n > 17 ? 3 : 0) - aim) * 0.3;
    const hand = { at: [0, 0] as const, up: 1 };
    aimed.push({ t: n / 60, hands: [hand, hand], way: [Math.cos(aim), Math.sin(aim)] });
  }
  const { among } = BurningHands.at({ key: 'j', aimed, far, lasts: 1, large: 1, burnt: [], among: [] }, 35 / 60);
  const gaps = among.flatMap(({ line = [] }) => line.slice(1).map(({ at: [x, y] }, i) =>
    Math.hypot(x - line[i]!.at[0], y - line[i]!.at[1])));
  expect(gaps.length).toBeGreaterThan(0);
  expect(gaps.filter(gap => gap > far / 2)).toEqual([]);
});
test('a stream that goes through a burst is all before it, or all behind it, and never cut where its lengths join', () => {
  const burst = FireBurst.at({ key: 'b', to: [0, -3], far: 2 }, 0.2);
  const rows = ([x, y]: readonly [number, number], way: readonly [number, number]): number => {
    const hand = { at: [x, y] as const, up: 1 }, aimed: Aimed[] = [0, 0.5].map(t => ({ t, hands: [hand, hand], way }));
    const jets = BurningHands.at({ key: 'j', aimed, far: 4, lasts: 1, large: 1, burnt: [], among: [] }, 0.5);
    const { among } = FireParts.all([burst, jets]), left = among.filter(p => p.of === 'fireJet');
    return new Set(left.filter(p => p.self![0] === left[0]!.self![0]).map(p => p.row)).size;
  };
  expect([rows([0, 0], [0, -1]), rows([0, -6], [0, 1])]).toEqual([1, 1]);
  expect(rows([9, 0], [0, -1])).toBeGreaterThan(1);
});
test('flames come out of the hands of whoever plays, which go only so far round, however far they have turned', () => {
  const round = (facing: number, aim: number): number => {
    const jets = new HallJets();
    jets.told({ kind: 'fans', at: [0, 0], way: [Math.cos(aim), Math.sin(aim)], far: 3, lasts: 1 });
    jets.on(16, [0, 0], facing);
    const [{ at: [a, b] }, { at: [c, d] }] = jets.all[0]!.aimed[0]!.hands, by = Math.atan2(b + d, a + c) - facing;
    return Math.atan2(Math.sin(by), Math.cos(by));
  };
  expect(round(0, 1)).toBeCloseTo(1);
  expect(round(0, 2.9)).toBeCloseTo(1.5);
  expect(round(3, 3.5 - 4 * Math.PI)).toBeCloseTo(0.5);
});
test('whoever burns does so from their feet, and along the whole of their length where they lie', () => {
  const rats = new HallRats();
  rats.told(new Float32Array([1, 5, 5, 0, 0]));
  const one = Object.assign(rats.all.get(1)!, { kind: 'goblin', alight: 900, facing: 0 });
  const where = (): number[][] => HallBurnt.pieces(rats.all, false, [0, 0, 20, 20]).filter(p => p.of === 'flame')
    .map(({ at, up = 0, row = 0 }) => [at[0] - 5, at[1] - 5, up, row - 5].map(n => Math.round(n * 100) / 100));
  expect(where()).toEqual([[0, 0, 0, 0.03]]);
  Object.assign(one, { dead: 400 });
  expect(where()).toEqual([[-0.67, 0, 0.09, 0.05], [-0.41, 0, 0.09, 0.05], [-0.13, 0, 0.09, 0.05]]);
});
