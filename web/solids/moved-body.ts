import type { Body, U, V } from './solid-types';

// The room that something fills which was laid elsewhere, so far to the east and the south of there.
export class MovedBody implements Body {
  readonly lo: V;
  readonly hi: V;
  constructor(private readonly of: Body, private readonly by: U) {
    const { lo: [a, b, c], hi: [d, e, f] } = of, [x, y] = by;
    [this.lo, this.hi] = [[a + x, b + y, c], [d + x, e + y, f]];
  }
  has(x: number, y: number, z: number): boolean { return this.of.has(x - this.by[0], y - this.by[1], z); }
}
