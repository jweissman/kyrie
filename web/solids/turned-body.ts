import type { Body, Line, V } from './solid-types';

// The room that a thing fills which was turned on a wheel.
export class TurnedBody implements Body {
  readonly lo: V;
  readonly hi: V;
  constructor(private readonly at: V, private readonly line: Line) {
    const [x, y, z] = at, [most, tall] = line.reduce(([a, b], [out, up]) => [Math.max(a, out), Math.max(b, up)],
      [0, 0]);
    this.lo = [x - most, y - most, z];
    this.hi = [x + most, y + most, z + tall];
  }
  has(a: number, b: number, c: number): boolean {
    const { at: [x, y, z], line, hi } = this;
    return c >= z && c <= hi[2] && Math.hypot(a - x, b - y) <= (line.find(p => p[1] >= c - z)?.[0] ?? 0);
  }
}
