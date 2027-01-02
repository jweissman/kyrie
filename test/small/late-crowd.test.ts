import { expect, test } from 'bun:test';
import { HallSparks } from '../../web/arenas/hall/hall-sparks';
import type { Effect, Point } from '../../web/effects/effect-types';
import { FireLight } from '../../web/effects/fire-light';
import { Force, type Struck } from '../../web/effects/spells/force';

// Late in a run there are thousands of pieces of gold, hundreds of blows and a hundred who stand in their light: what
// is asked of each of them in a frame is no more than is seen (OR-14393).
const nobody = { where: (): undefined => undefined, had: (): void => undefined, yours: (): void => undefined };
const on = (sparks: HallSparks, ms: number): void => { sparks.on(ms, [0, 0], nobody); };

test('gold that lies still is told by its rows, and only what is in view', () => {
  const sparks = new HallSparks(), at: Point[] = [[5, 9], [5, 3], [50, 4], [7, 3], [5, 40]];
  for (const [spark, place] of at.entries()) { sparks.told({ kind: 'leaves', spark, at: place }); }
  expect(sparks.lying([0, 0], [20, 20])).toEqual([]);
  on(sparks, 500);
  expect(sparks.stirs.size).toBe(0);
  expect(sparks.lying([0, 0], [20, 20]).map(s => [...s.has])).toEqual([[1], [3], [0]]);
});
test('gold that goes to a foe lies still no more, and lies again where that foe has fallen', () => {
  const sparks = new HallSparks(), all = { ...nobody, where: (): Point | undefined => up ? [9, 5] : undefined };
  let up = true;
  for (const spark of [1, 2, 3]) { sparks.told({ kind: 'leaves', spark, at: [5, 1 + 2 * spark] }); }
  on(sparks, 500);
  sparks.told({ kind: 'comes', spark: 2, to: 'ogre-7' });
  sparks.on(250, [0, 0], all);
  expect(sparks.lying([0, 0], [20, 20]).map(s => [...s.has])).toEqual([[1], [3]]);
  up = false;
  sparks.on(16, [0, 0], all);
  sparks.on(16, [0, 0], all);
  const lies = sparks.lying([0, 0], [20, 20]);
  expect(lies.map(s => [...s.has])).toEqual([[1], [2], [3]]);
  expect(lies[1]!.at[0]).toBeGreaterThan(5.9);
});
test('gold that lies close together is one larger piece, which gives every spark of it, and never over an edge', () => {
  const sparks = new HallSparks(), sizes = (): number[] => sparks.lying([0, 0], [20, 20]).map(s => s.has.size);
  sparks.high = ([x]): number => x < 10 ? 2 : 0;
  let many = 0;
  for (let n = 0; n < 400; n++) {
    sparks.told({ kind: 'leaves', spark: n, at: [10 + (n * 0.618 % 1 - 0.5) * 4, 5 + (n * 0.377 % 1 - 0.5) * 4] });
    sparks.on(20, [0, 0], nobody);
  }
  on(sparks, 500);
  expect([sizes().length < 16, sizes().reduce((a, b) => a + b)]).toEqual([true, 400]);
  for (const { at: [x], has } of sparks.lying([0, 0], [20, 20])) {
    expect([...has].every(n => (n * 0.618 % 1 < 0.5) === x < 10)).toBe(true);
  }
  for (let n = 0; n < 400; n++) { sparks.told({ kind: 'comes', spark: n }); }
  expect(sparks.stirs.size).toBeLessThan(24);
  for (let i = 0; i < 200; i++) { sparks.on(20, [10, 5], { ...nobody, yours: () => { many++; } }); }
  expect([many, sparks.all.size, sizes()]).toEqual([400, 0, []]);
});
test('a place has the light of every fire that reaches it, in their order, and of no other', () => {
  const light = new FireLight(), fires = Array.from({ length: 300 }, (_, i): Effect => ({ key: `blow/${i}`,
    at: [i * 7.3 % 40, i * 3.1 % 30], substance: 'light of magic', shape: 'none', size: 1, reach: 1 + i % 5,
    strong: (i * 0.37 % 1) ** 2 }));
  for (const [x, y] of [[3.9, 4.1], [20, 15], [-2, 7], [39.5, 29.9]] as const) {
    const near = fires.filter(({ at: [a, b], reach = 0, strong = 1 }) => {
      const far = ((x - a) ** 2 + (y - b) ** 2) / reach ** 2;
      return far < 1 && (1 - far) ** 2 / (1 + 4 * far) * strong > 0.02;
    });
    expect(light.at([x, y], fires, 1).map(l => l.by)).toEqual(near.map(f => f.key));
  }
});
test('a blow that is asked of again throws off the same, however many others there are', () => {
  const blow = (n: number): Struck => ({ key: `blow/${n}`, at: [5, 5], up: 0.6, way: [1, 0], with: 'magic_missile', hard: 0.6,
    share: 0.5, kills: true, last: false, large: 1, since: 0.2 });
  const one = blow(1), first = Force.bits(one);
  for (let n = 2; n < 900; n++) { Force.bits(blow(n)); }
  expect(first.length).toBeGreaterThan(4);
  expect(Force.bits(one)).toEqual(first);
  expect(Force.bits(blow(1))).toEqual(first);
});
