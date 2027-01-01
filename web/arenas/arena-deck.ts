import type { Point } from 'kyr-cartographer';
import type { Arena, Box } from './arena-types';

// The floor of a storey, as far as it goes: what is beyond it, or in a well of it, is open to whatever is below.
export class ArenaDeck {
  // more: how far past its edge it is still held to be, for the wall there is about it.
  static holds({ pointed = [] }: Pick<Arena, 'pointed'>, [x, y]: Point, more = 0): boolean {
    const about = more ? [[0, 0], [more, 0], [-more, 0], [0, more], [0, -more]] as const : [[0, 0]] as const;
    return pointed.some(({ what, outline, holes = [] }) => what === 'room' && about.some(([a, b]) =>
      this.within(outline, x + a, y + b) && !holes.some(h => this.within(h, x + a, y + b))));
  }
  // Whether a line over the floor goes over an outline anywhere past a row of it.
  static crosses(line: readonly Point[], [[ax, ay], [bx, by]]: readonly [Point, Point], past: number): boolean {
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
    for (let i = 0; i <= steps; i++) {
      const [x, y] = [ax + (bx - ax) * i / steps, ay + (by - ay) * i / steps];
      if (y > past && this.within(line, x, y)) { return true; }
    }
    return false;
  }
  static box([l, t, w, h]: Box): Point[] { return [[l, t], [l + w, t], [l + w, t + h], [l, t + h]]; }
  static within(line: readonly Point[], x: number, y: number): boolean {
    let inside = false;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [ax, ay] = line[i]!, [bx, by] = line[j]!;
      if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) { inside = !inside; }
    }
    return inside;
  }
}
