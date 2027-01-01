import { describe, expect, test } from 'bun:test';
import { Blocks } from '../web/effects/blocks';
import { Slabs } from '../web/effects/slabs';

// Whoever is hidden by what stands is further off than the row it is told by, and whoever is seen nearer.
describe('the parts of what stands, by the row of their backs', () => {
  const rows = (foot: [number, number][]): number[] => Slabs.of(foot).map(Slabs.row.bind(Slabs));
  const wall: [number, number][] = [[2, 1], [3, 1], [3, 12], [2, 12]];
  test('a wall that goes down the floor hides whoever is behind it, and nobody who goes along beside it', () => {
    const [row, ...rest] = rows(wall);
    expect(rest).toEqual([]);
    expect(row!).toBeGreaterThan(0.58);
    for (const beside of [1.42, 2, 6, 11.9]) { expect(row!).toBeLessThan(beside); }
  });
  test('a wall with a corner hides whoever is behind either leg of it', () => {
    // Down the floor, and then to the right along its near end.
    const [down, along] = rows([[2, 1], [3, 1], [3, 8], [9, 8], [9, 9], [2, 9]]);
    expect(down!).toBeLessThan(1.5);
    expect(along!).toBeWithin(7.58, 8.42);
  });
  test('a wall has one top however long it is, and a root has none', () => {
    const long = (kind: string): boolean => !!Blocks.of([{ what: 'thing', kind, at: [2, 12], high: 1.2,
      outline: [[2, -0.2], [3, -0.2], [3, 12], [2, 12]] }]).all[0]!.sprawls;
    expect([long('wall'), long('root')]).toEqual([false, true]);
  });
  test('the parts are all of it, and no more', () => {
    for (const [foot, whole] of [[wall, 11], [[[0, 0], [4, 0], [4, 4], [3, 4], [3, 1], [1, 1], [1, 4], [0, 4]], 10],
      [[[1, 0], [2, 1], [1, 2], [0, 1]], 2]] as [[number, number][], number][]) {
      const all = Slabs.of(foot).map(({ far: [a, b], near: [c, d] }) =>
        (b[0] - a[0]) * (c[1] + d[1] - a[1] - b[1]) / 2);
      expect(all.reduce((sum, n) => sum + n, 0)).toBeCloseTo(whole, 6);
    }
  });
});
