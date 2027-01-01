import { describe, expect, it } from 'bun:test';
import { Mosaic } from '../scripts/arenas/mosaic';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { ArenaBook } from '../scripts/arenas/arena-book';

// The painting of an arena cut into tiles (OR-14116): what is under two of them is the same in both, and it is as solid
// at half the size as it was.
describe('the tiles of an arena', () => {
  it('meet with no seam: two parts that overlap are the same there to the byte', () => {
    const plan = ArenaSheets.plan(ArenaBook.all.of('great-hall', 'one')), unit = 30;
    const [a, b] = ([[30, 28, 5, 5], [33, 28, 5, 5]] as const).map(box => ArenaSheets.painted(plan, unit, box));
    const rows = Array.from({ length: a!.tall }, (_, y) => y * a!.wide * 4);
    expect(rows.every(row => Buffer.from(a!.rgba.slice(row + 3 * unit * 4, row + 5 * unit * 4))
      .equals(Buffer.from(b!.rgba.slice(row, row + 2 * unit * 4))))).toBe(true);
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
});
