import type { Body, V } from './solid-types';

// The room that a ball fills.
export class BallBody implements Body {
  readonly lo: V;
  readonly hi: V;
  constructor(private readonly at: V, private readonly out: number) {
    const [x, y, z] = at;
    this.lo = [x - out, y - out, z - out];
    this.hi = [x + out, y + out, z + out];
  }
  has(a: number, b: number, c: number): boolean {
    const { at: [x, y, z], out } = this;
    return Math.hypot(a - x, b - y, c - z) <= out;
  }
}
