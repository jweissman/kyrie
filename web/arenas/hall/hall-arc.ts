import type { Point } from 'kyr-cartographer';
import { OverGround, type High } from '../../effects/spells/over-ground';

// The way a bolt goes through the air: the place on the floor that it leaves, and how high over it; the place it comes
// to, and how high; how far it swings out to one side as it leaves the hand, in squares; and how much higher it goes
// than either, at the middle, as one does that springs from foe to foe. high: how high the floor is, where it is not
// all of one height.
export interface Arc { from: Point; leaves: number; to: Point; meets: number; bend: number; springs: number;
  high?: High | undefined }
// Where it is over the floor, and how high.
export interface Aloft { at: Point; up: number }

// Where a bolt is at any part of its way, from 0 to 1, and which way it goes there as it is seen: across the screen and
// down it, where what goes up in the air goes up the screen too. Its head, its trail and its light are all read from
// this one line, so that none can point another way than it flies.
export class HallArc {
  static long({ from, to }: Arc): number { return Math.hypot(to[0] - from[0], to[1] - from[1]); }
  static place(arc: Arc, part: number): Aloft {
    const { from, from: [x, y], leaves, to, to: [a, b], meets, bend, springs, high } = arc;
    const u = Math.max(0, Math.min(1, part)), [dx, dy] = [a - x, b - y], off = Math.hypot(dx, dy) || 1;
    // Out soon, and in again slowly: at its widest a third of the way.
    const aside = bend * 6.75 * u * (1 - u) ** 2;
    const at: Point = [x + dx * u - dy / off * aside, y + dy * u + dx / off * aside];
    const over = OverGround.more(high, [from, to], u, at);
    return { at, up: over + leaves + (meets - leaves) * u + springs * 4 * u * (1 - u) };
  }
  static seen(arc: Arc, part: number): Point {
    const { at, up } = HallArc.place(arc, part);
    return [at[0], at[1] - up - (arc.high?.(at) ?? 0)];
  }
  // Which way it is seen to go, a length of one.
  static way(arc: Arc, part: number): Point {
    const u = Math.max(0, Math.min(0.999, part)), [x, y] = HallArc.seen(arc, u), [a, b] = HallArc.seen(arc, u + 0.001);
    const off = Math.hypot(a - x, b - y);
    return off ? [(a - x) / off, (b - y) / off] : [1, 0];
  }
}
