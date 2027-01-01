import { describe, expect, it } from 'bun:test';
import { Mosaic } from '../scripts/arenas/mosaic';
import { TileHands } from '../scripts/arenas/tile-hands';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { ArenaBook } from '../scripts/arenas/arena-book';

// The painting of an arena cut into tiles (OR-14116): what is under two of them is the same in both, and it is as solid
// at half the size as it was.
describe('the tiles of an arena', () => {
  it.each([
    ['in the great hall', 'great-hall', [[30, 28, 5, 5], [33, 28, 5, 5], [33, 28, 2, 5]]],
    ['where a room with coloured glass lies to the left of the one', 'hall-of-the-tree',
      [[215, 14, 12, 12], [219, 18, 4, 4], [219, 18, 4, 4]]],
    ['over the top of a pillar', 'hall-of-the-tree', [[79, 46, 15, 8], [89, 46, 8, 8], [90, 50, 4, 3]]],
    ['over a pool that is larger than either', 'hall-of-the-tree', [[222, 56, 9, 9], [226, 58, 10, 10], [226, 58, 5, 7]]],
  ] as const)('meet with no seam %s: two parts that overlap are the same there to the byte', (_, kind, [one, two, both]) => {
    const plan = ArenaSheets.plan(ArenaBook.all.of(kind, 'one')), unit = 24;
    const [a, b] = [one, two].map(part => {
      const { wide, rgba } = ArenaSheets.painted(plan, unit, part), [x, y, w, h] = both;
      return Buffer.concat(Array.from({ length: h * unit }, (__, row) => {
        const from = (((y - part[1]) * unit + row) * wide + (x - part[0]) * unit) * 4;
        return Buffer.from(rgba.slice(from, from + w * unit * 4));
      }));
    });
    expect(a!.equals(b!)).toBe(true);
  });
  it('are half the size by the mean of each four points, by how solid each is', () => {
    const { wide, tall, rgba } = new Mosaic(2, 2, Uint8ClampedArray.from(
      [200, 100, 0, 255, 0, 0, 0, 0, 100, 100, 0, 255, 0, 0, 0, 0])).half();
    expect([wide, tall, [...rgba]]).toEqual([1, 1, [150, 100, 0, 128]]);
  });
  it('are as large at the edge of the whole, clear past it, and none where nothing is painted', () => {
    const all = new Mosaic(4, 4);
    all.put(new Mosaic(1, 1, Uint8ClampedArray.from([9, 9, 9, 255])), [3, 3], [0, 0, 1, 1]);
    const cut = all.tile([2, 2], 4)!;
    expect([cut.wide, cut.tall, cut.rgba[(1 * 4 + 1) * 4 + 3], cut.rgba[(3 * 4 + 3) * 4 + 3]]).toEqual([4, 4, 255, 0]);
    expect(all.tile([0, 0], 2)).toBeUndefined();
  });
  // In megabytes: what there is for all, and so how many paint.
  it.each([[1000, 1], [3000, 1], [4000, 2], [8000, 4], [64000, 4]])('are painted, where %d MB are free, by %d at once', (there, hands) => {
    expect(TileHands.of(4, there, 8)).toBe(hands);
    expect(TileHands.of(1, there, 8)).toBe(1);
    expect(TileHands.of(4, there, 1)).toBe(1);
  });
});
