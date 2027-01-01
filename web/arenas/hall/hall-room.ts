import { Runs, type Point, type Pointed } from 'kyr-cartographer';
import type { Arena, Box } from '../arena-types';

// The plainest hall there is (OR-13983): a floor, a wall about it, and a few more to go behind. It is told as any other
// arena is, so that whoever draws one can draw it; the play asks nothing else of it.
export class HallRoom {
  static readonly size = [64, 40] as const;
  // How high a wall stands, in squares; and how many points of the grid there are to one.
  static readonly high = 1.2;
  private static readonly fine = 4;
  static readonly start: Point = [30, 20];
  static readonly straw: Point = [30, 14];
  // Where rats come in, one in the middle of each side.
  static readonly doors: readonly Point[] = [[32, 1.6], [62.4, 20], [32, 38.4], [1.6, 20]];
  // The walls: those about it, and those within.
  static readonly walls: readonly Box[] = [[1, 0, 62, 1], [1, 39, 62, 1], [0, 0, 1, 40], [63, 0, 1, 40],
    [14, 10, 9, 1], [38, 8, 1, 10], [22, 26, 1, 6], [33, 27, 10, 1]];
  static arena(): Arena {
    const { fine, size: [wide, tall], start, high } = this;
    return { key: 'one', kind: 'plain-hall', name: 'The practice hall', asks: 'Walk, and shoot.',
      box: [0, 0, wide, tall],
      picture: { units: [64], tile: 512, over: 0 }, start: { at: start }, wide, tall, fine, step: this.step(),
      pointed: this.walls.map((at, i) => ({ name: `wall-${i}`, what: 'thing', kind: 'wall', at, high,
        outline: this.stands(at) }) satisfies Pointed) };
  }
  // A wall as it is seen: its foot, and its height up the page.
  private static stands([x, y, w, h]: Box): Point[] {
    return [[x, y - this.high], [x + w, y - this.high], [x + w, y + h], [x, y + h]];
  }
  private static step(): number[] {
    const { fine, size: [wide, tall] } = this, grid = new Uint8Array(wide * tall * fine * fine);
    for (const [x, y, w, h] of this.walls) {
      for (let j = y * fine; j < (y + h) * fine; j++) { grid.fill(1, (j * wide + x) * fine,
        (j * wide + x + w) * fine); }
    }
    return Runs.of(grid);
  }
}
