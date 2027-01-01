import type { Point } from 'kyr-cartographer';
import type { Arena } from './arena-types';

// The floor of a storey, as far as it goes: what is beyond it, or in a well of it, is open to whatever is below.
export class ArenaDeck {
  static holds({ pointed = [] }: Pick<Arena, 'pointed'>, [x, y]: Point): boolean {
    return pointed.some(({ what, outline, holes = [] }) =>
      what === 'room' && this.within(outline, x, y) && !holes.some(h => this.within(h, x, y)));
  }
  static within(line: readonly Point[], x: number, y: number): boolean {
    let inside = false;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [ax, ay] = line[i]!, [bx, by] = line[j]!;
      if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) { inside = !inside; }
    }
    return inside;
  }
}
