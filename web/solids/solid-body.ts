import type { Body, V } from './solid-types';
import { Ways } from './solid-ways';

// The room that a piece fills: what is squared, by its middle, half its size and its own three ways.
export class SquaredBody implements Body {
  readonly lo: V;
  readonly hi: V;
  constructor(private readonly at: V, private readonly half: V, private readonly ways: readonly [V, V, V]) {
    const reach = [0, 1, 2].map(i => ways.reduce((sum, w, k) => sum + Math.abs(w[i]!) * half[k]!, 0)) as unknown as V;
    this.lo = Ways.less(at, reach);
    this.hi = Ways.and(at, reach);
  }
  has(x: number, y: number, z: number): boolean {
    const d = Ways.less([x, y, z], this.at);
    return this.ways.every((w, i) => Math.abs(Ways.dot(d, w)) <= this.half[i]!);
  }
}
