import type { Point } from 'kyr-cartographer';
import type { Pointed } from './arena-types';

// What is at a point of a drawn floor: the first of the list whose outline holds it, the nearest first.
export class Pointing {
  static at(all: readonly Pointed[], at: Point): Pointed | undefined {
    return all.find(p => this.within(p.outline, at) && !p.holes?.some(h => this.within(h, at)));
  }
  // Whether a line drawn from the point to the right crosses the outline an odd number of times.
  static within(line: readonly Point[], [x, y]: Point): boolean {
    let inside = false;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [[ax, ay], [bx, by]] = [line[i]!, line[j]!];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) { inside = !inside; }
    }
    return inside;
  }
}
