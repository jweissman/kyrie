import type { Point } from '../effect-types';

// How high the floor is at any place, in squares.
export type High = (at: Point) => number;

// What goes through the air from one place to another goes straight, whatever the floor beneath it does: each of its
// places is told by how high it is over the floor there, and so this much is to be added to that.
export class OverGround {
  // part: how much of the way is gone, from 0 to 1; at: where it is by then.
  static more(high: High | undefined, [from, to]: readonly [Point, Point], part: number, at: Point): number {
    if (!high) { return 0; }
    const first = high(from);
    return first + (high(to) - first) * part - high(at);
  }
}
