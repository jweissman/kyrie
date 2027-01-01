import { expect, test } from 'bun:test';
import { Blocks } from '../../web/effects/blocks';
import { FireLight } from '../../web/effects/fire-light';
import type { Effect } from '../../web/effects/effect-types';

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
