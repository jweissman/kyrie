import { expect, test } from 'bun:test';
import { SolidBlocks } from '../web/solids/solid-blocks';
import { SolidPlaces } from '../web/solids/solid-places';
import { Solids } from '../web/solids/solids';
import { GroveTree } from '../web/solids/grove-tree';
import { Leafage } from '../web/solids/leafage';
import { MonumentPlaces } from '../scripts/performance/monument-places';
import { Monuments } from '../scripts/performance/monuments';

type At = readonly [number, number, number];
const { solids } = SolidPlaces.of('kings-court')!, { blocks, order, floats, casting } = solids;
const corner = (i: number): At => [0, 1, 2].map(n => floats[order[i]! * Solids.wide + n]!) as unknown as At;

test('every face of a place is in one block, whole, and those that throw a shadow are together', () => {
  let next = 0;
  for (const { from, many, lo, hi } of blocks) {
    expect(from).toBe(next);
    expect(many % 3).toBe(0);
    expect(from >= casting || from + many <= casting).toBe(true);
    for (let i = from; i < from + many; i++) {
      expect(corner(i).every((v, n) => v >= lo[n]! && v <= hi[n]!)).toBe(true);
    }
    next = from + many;
  }
  expect(next).toBe(order.length);
});

// The same as the shader has it (seeing, in solid-shader), said by itself.
const eye = [-300, -200, 40, 1400], page = [500, 400, 1000, 800];
const over = ([x, y, z]: At): boolean => {
  const k = 1400 / (1400 - z * 40), a = 500 + (-300 + x * 40 - 500) * k;
  const b = 400 + (-200 + (y - 1.15 * z) * 40 - 400) * k;
  return a > 0 && a < 1000 && b > 0 && b < 800;
};
const within = ([x, y, z]: At): boolean => {
  const near = y - 10, lens = 1 / Math.tan(0.525);
  return near > 0.1 && near < 100 && Math.abs(x - 20) * lens * 0.8 < near && Math.abs(z - 1.5) * lens < near;
};

test('no block that has anything in sight is left out, from above or from somebody’s own eyes; and many are', () => {
  for (const [told, sees] of [[{ eye, page, flip: [-9, 0, 0, 0], looks: [0, 0, 1, 0] }, over],
    [{ eye, page, flip: [-9, 0, 0, 0], head: [20, 10, 1.5, 1], looks: [Math.PI / 2, 0, 1 / Math.tan(0.525), 1] },
      within]] as const) {
    const seen = new Set(SolidBlocks.seen(blocks, told));
    for (const block of blocks.filter(b => !seen.has(b))) {
      for (let i = block.from; i < block.from + block.many; i++) { expect(sees(corner(i))).toBe(false); }
    }
    expect(seen.size).toBeGreaterThan(0);
    expect(SolidBlocks.faces([...seen])).toBeLessThan(order.length / 3 * 0.9);
  }
});

test('blocks that are neighbours in the order are asked of the card at once', () => {
  expect(SolidBlocks.runs(blocks)).toEqual([[0, order.length]]);
  expect(SolidBlocks.runs(blocks.filter((_, i) => i !== 1))).toHaveLength(2);
});

test('moving the great tree moves its wood and leaves together without changing its shape', () => {
  const tree = (by: readonly [number, number]) => {
    const of = new Solids(), leaves = new Leafage();
    new GroveTree(of, leaves, by).put();
    return { floats: of.floats, cards: leaves.cards };
  };
  const one = tree([0, 0]), moved = tree([16, 11]);
  const parts = [[one.floats, moved.floats, Solids.wide], [one.cards, moved.cards, Leafage.wide]] as const;
  for (const [a, b, each] of parts) {
    expect(b.length).toBe(a.length);
    for (let i = 0; i < a.length; i++) {
      const n = i % each, delta = n === 0 ? 16 : n === 1 ? 11 : 0;
      expect(b[i]!).toBeCloseTo(a[i]! + delta, 4);
    }
  }
});

test('stress places include their geometry in their bounds and repeat the whole tree', () => {
  const wood = MonumentPlaces.wood(2);
  expect(wood.airy!.leaves.length).toBe(MonumentPlaces.wood(1).airy!.leaves.length * 4);
  for (const place of [wood, MonumentPlaces.monument(2)]) {
    const { solids: { floats }, lo, hi } = place;
    expect(place.solids.order.length).toBeGreaterThan(0);
    for (let i = 0; i < floats.length; i += Solids.wide) {
      for (const n of [0, 1, 2]) {
        expect(floats[i + n]!).toBeGreaterThanOrEqual(lo[n]! - 0.00001);
        expect(floats[i + n]!).toBeLessThanOrEqual(hi[n]! + 0.00001);
      }
    }
  }
});

test('benchmark sizes reject malformed or unbounded workloads before building', () => {
  expect(Monuments.sizes('', 8)).toEqual([]);
  expect(Monuments.sizes('1,2,2', 8)).toEqual([1, 2]);
  for (const sizes of ['0', '-1', '1.5', '9', 'NaN', '1,']) {
    expect(() => Monuments.sizes(sizes, 8)).toThrow();
  }
});
