import { ForestGround } from '../../src/topology/road/forest-ground';
import { ForestPlan } from '../../src/topology/road/forest-plan';
import type { Body, V } from './solid-types';

// The ground of the forest road as it is drawn (ForestGround): kept at every half square, and some way past the place.
// At the ford it goes down between the stones that one walks on.
export class ForestLie implements Body {
  static readonly past = 24;
  private static readonly each = 0.5;
  private static had?: ForestLie;
  static get one(): ForestLie { return this.had ??= new ForestLie(); }
  readonly lo: V = [-ForestLie.past, -ForestLie.past, -6];
  readonly hi: V = [ForestPlan.size[0] + ForestLie.past, ForestPlan.size[1] + ForestLie.past, 12];
  private readonly wide = (this.hi[0] - this.lo[0]) / ForestLie.each + 1;
  private readonly tall = (this.hi[1] - this.lo[1]) / ForestLie.each + 1;
  private readonly ups = new Float32Array(this.wide * this.tall);
  private constructor() {
    for (let k = 0; k < this.tall; k++) {
      for (let i = 0; i < this.wide; i++) {
        this.ups[k * this.wide + i] = ForestLie.bare(this.lo[0] + i * ForestLie.each, this.lo[1] + k * ForestLie.each);
      }
    }
  }
  private static bare(x: number, y: number): number {
    const up = ForestGround.bare(x, y);
    if (x < 216 || x > 232 || Math.abs(y - 54.3) > 5) { return up; }
    return up - 0.75 * (1 - ForestGround.smooth((ForestGround.off(x, y) - 3) / 1.6));
  }
  high(x: number, y: number): number {
    const { wide, tall, ups, lo } = this, { each } = ForestLie;
    const [a, b] = [Math.max(0, Math.min(wide - 1.001, (x - lo[0]) / each)), Math.max(0, Math.min(tall - 1.001,
      (y - lo[1]) / each))];
    const [i, k] = [Math.floor(a), Math.floor(b)], [s, t] = [a - i, b - k], c = k * wide + i;
    return (ups[c]! * (1 - s) + ups[c + 1]! * s) * (1 - t) + (ups[c + wide]! * (1 - s) + ups[c + wide + 1]! * s) * t;
  }
  has(x: number, y: number, z: number): boolean { return z < this.high(x, y) - 0.2; }
}
