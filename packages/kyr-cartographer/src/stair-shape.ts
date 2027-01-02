import type { Box, Point, Side } from './plan-types';

// Where a line of sight ends on a stair that goes down: on a tread, on the face of a step, or on a wall of the cut; at
// what place, how deep, and along which of the faces it is (at): along the stair and across it, or along a wall and
// down it. near: how far it is from the next edge of its own stone that lies over it, in squares.
export interface Struck { of: 'tread' | 'riser' | 'wall'; way: Side | 'up'; at: Point; deep: number; step: number }

// A stair as a body, which is told once for whoever draws one and for whoever goes on it: on which squares, the side
// that it goes to, and how far down or up it goes there. Its treads are all of one depth, and its steps of one height.
export class StairShape {
  // So many steps to a square, and how far it goes up or down in a square.
  private static readonly each = 2;
  private static readonly steep = { down: 0.3, up: 0.45 } as const;
  // However short it is, so far.
  private static readonly least = 0.6;
  // How much of a step is gone over while a body comes on to its level.
  private static readonly treads = 0.45;
  readonly steps: number;
  readonly long: number;
  readonly rise: number;
  constructor(readonly at: Box, readonly side: Side, readonly goes: 'up' | 'down') {
    this.long = side % 2 ? at[3] : at[2];
    this.steps = Math.max(3, Math.round(this.long * StairShape.each));
    this.rise = Math.max(StairShape.least, this.long * StairShape.steep[goes]);
  }
  // How far along it a place is, from 0 at its beginning to 1 at its end.
  along([x, y]: Point): number {
    const [l, t, w, h] = this.at;
    return [(x - l) / w, (y - t) / h, (l + w - x) / w, (t + h - y) / h][this.side]!;
  }
  // Which step a place is on, and how far from the floor that it begins at.
  step(at: Point): number { return Math.min(this.steps - 1, Math.max(0, Math.floor(this.along(at) * this.steps))); }
  off(step: number): number { return (step + 1) / this.steps * this.rise; }
  on([x, y]: Point): boolean {
    const [l, t, w, h] = this.at;
    return x > l && x < l + w && y > t && y < t + h;
  }
  // How far over the floor somebody is who goes on it, and under that less than nothing: they come on to each step in
  // the first part of it, and go along it level.
  height(at: Point): number {
    if (!this.on(at)) { return 0; }
    const far = this.along(at) * this.steps, step = Math.floor(far);
    const part = Math.min(1, (far - step) / StairShape.treads);
    return (step + part * part * (3 - 2 * part)) / this.steps * this.rise * (this.goes === 'up' ? 1 : -1);
  }
}
