import { expect, test } from 'bun:test';
import { Blocks } from '../../web/effects/blocks';
import { FireLight } from '../../web/effects/fire-light';
import type { Effect } from '../../web/effects/effect-types';
import { HallDangers } from '../../web/arenas/hall/hall-dangers';
import type { Rat } from '../../web/arenas/hall/hall-rats';
import { HallWields } from '../../web/arenas/hall/hall-wields';
import type { Happening } from '../../src/survival/hall-types';

// How far one sees about a place is looked for anew in every frame for each light that moves (OR-14344), among the
// edges of what stands near it alone.
const pillar = (x: number, y: number): readonly (readonly [number, number])[] =>
  [[x - 1, y - 1], [x + 1, y - 1], [x + 1, y + 1], [x - 1, y + 1]];
const blocks = new Blocks([[10, 10], [60, 40]].map(([x, y]) => ({ foot: pillar(x!, y!), high: 3,
  box: [x! - 1, y! - 1, x! + 1, y! + 1], drawn: [] })));

test('one sees as far as the face of what stands there, and past what stands further off', () => {
  const seen = blocks.around([5, 10], 8, 6);
  expect([...seen].map(n => Math.round(n * 100) / 100)).toEqual([4, 6, 6, 6, 6, 6, 6, 6]);
  // From the very edge of a part of the floor, and from one that nothing stands by.
  expect(blocks.around([8, 10], 4, 2)[0]).toBeCloseTo(1, 5);
  expect([...blocks.around([30, 30], 4, 5)]).toEqual([5, 5, 5, 5]);
  expect(blocks.around([52, 40], 4, 20)[0]).toBeCloseTo(7, 5);
});
test('what is known of a light that lies still is kept, however many others come and go', () => {
  const light = new FireLight(blocks), at = [5, 10] as const;
  const one = (key: string, x: number): Effect => ({ key, at: [x, 10], substance: 'gold', shape: 'none', size: 1,
    reach: 6 });
  const still: Effect = { ...one('still', 5), at }, first = light.round(still);
  expect(first).toBeDefined();
  for (let i = 0; i < 1500; i++) { light.round(one(`goes/${i}`, 4 + i % 40 / 10)); light.round(still); }
  expect(light.round(still)).toBe(first);
});

test('a light is stopped by the trunk of a tree, and goes over its roots (DR-733)', () => {
  // A star of eight roots, each ten squares long, round a trunk of three.
  const outline = Array.from({ length: 256 }, (_, i) => {
    const way = i / 128 * Math.PI, far = i % 32 < 16 ? 10 : 3;
    return [Math.cos(way) * far, Math.sin(way) * far] as const;
  });
  const tree = Blocks.of([{ kind: 'greattree', at: [-10, -10, 20, 20], outline, high: 4 }]);
  expect(tree.clear([-9, -6], [-6, -9])).toBe(true);
  expect(tree.clear([-9, 0], [9, 0.1])).toBe(false);
});

test('a statue stands on its foot alone, and its wings are no wall beside it (OR-14395)', () => {
  const [winged] = Blocks.of([{ what: 'thing', kind: 'effigy', at: [0, 0, 6, 7], high: 4.7,
    outline: [[0, 0], [2, 3], [4, 3], [6, 0], [4, 4], [4, 7], [2, 7], [2, 4]] }]).all;
  expect([winged!.shaped, ...winged!.box.map(n => Math.round(n * 10) / 10)]).toEqual([true, 2, 4.7, 4, 7]);
  const [pier] = Blocks.of([{ what: 'pier', kind: 'pier', at: [0, 0, 1, 2], high: 1.6,
    outline: [[0, 0], [1, 0], [1, 2.6], [0, 2.6]] }]).all;
  expect(pier!.shaped).toBeUndefined();
});
test('the dust of clubs is of three blows at the most, low, thin, and behind whoever stands in it', () => {
  const crowd = new Map(Array.from({ length: 12 }, (_, n) =>
    [n, { smote: { at: [10, 10], wide: 1.5, since: 40 + n, up: 400 } } as unknown as Rat] as const));
  const dust = HallDangers.marks(crowd, false).filter(e => e.substance === 'dust');
  expect(dust.length).toBe(21);
  expect(Math.max(...dust.map(e => e.at[1]))).toBeLessThan(10);
  expect(Math.max(...dust.map(e => e.strong!))).toBeLessThan(0.45);
});
test('the band behind a blade is whole: it goes one way, bends and has its edge outside (OR-14369)', () => {
  const wields = new HallWields(), at = [10, 10] as const;
  wields.told({ kind: 'circles', up: 0.2, rounds: 2, again: 0.3, far: 2 } as Happening);
  let many = 0;
  for (let i = 0; i < 90; i++) {
    wields.on(1000 / 60, { at, facing: 1 });
    for (const { line = [], form, row } of wields.shown(at, 1, false).over) {
      const ways = line.map(p => Math.atan2(p.at[1] - p.up - 9.3, p.at[0] - 10));
      const steps = ways.slice(1).map((w, k) => Math.atan2(Math.sin(w - ways[k]!), Math.cos(w - ways[k]!)));
      const round = steps.reduce((a, b) => a + b, 0);
      expect(steps.filter(s => s * round < 0).length).toBe(0);
      expect(Math.max(...steps.map(Math.abs))).toBeLessThan(0.3);
      expect(form![1]).toBe(round > 0 ? 1 : -1);
      expect(row).toBeGreaterThan(14);
      many++;
    }
  }
  expect(many).toBeGreaterThan(20);
});
