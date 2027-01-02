import { ForestGround } from '../../src/topology/road/forest-ground';
import { ForestPlan } from '../../src/topology/road/forest-plan';
import { ForestLie } from './forest-lie';
import { SolidChance } from './solid-chance';
import type { U, V } from './solid-types';
import type { Solids } from './solids';

type Plot = readonly [x: number, y: number, wide: number, tall: number];

// The ground of the forest road, over all five countries and some way past them (DR-757), and the brook in its ravine.
export class ForestLands {
  private static readonly plot = 12;
  constructor(private readonly of: Solids) {}
  put(): void { this.ground(); this.brook(); this.of.bodies.push(ForestLie.one); }
  // Square by square where one walks; and past that in larger pieces, which go a little under the others.
  private ground(): void {
    const { past } = ForestLie, { plot } = ForestLands, [wide, tall] = ForestPlan.size;
    for (let x = 0; x < wide; x += plot) {
      for (let y = 0; y < tall; y += plot) { this.laid([x, y, plot, Math.min(plot, tall - y)], 1); }
    }
    for (const [x, y, w, h] of [[-past, -past, wide + 2 * past, past + 0.5], [-past, tall - 0.5, wide + 2 * past,
      past + 0.5],
      [-past, 0, past + 0.5, tall], [wide - 0.5, 0, past + 0.5, tall]] as const) {
      const many = Math.ceil(w / 26);
      for (let i = 0; i < many; i++) { this.laid([x + i * w / many, y, w / many, h], 0.5, 0.06); }
    }
  }
  private laid(plot: Plot, each: number, under = 0): void {
    this.of.hung({ many: [Math.ceil(plot[2] * each), Math.ceil(plot[3] * each)], stuff: 'land', out: [0, 0, 1],
      whole: true, cast: true, worn: ForestLands.worn, at: ForestLands.lie.bind(undefined, plot, under) });
  }
  private static lie(this: void, [l, t, w, h]: Plot, under: number, ...[a, b]: U): V {
    const [x, y] = [l + w * a, t + h * b];
    return [x, y, ForestLie.one.high(x, y) - under];
  }
  // Trodden on a way; and less than nothing by the brook and under it.
  private static worn(this: void, x: number, y: number): number {
    const wet = ForestGround.water + 0.5 - ForestLie.one.high(x, y), { from, to } = ForestGround.bridge;
    if (wet > 0) { return -Math.min(1, wet); }
    if (x > from && x < to && y < 36) { return 0; }
    return Math.max(0, Math.min(1, (0.5 - ForestGround.clear(x, y) - 0.9 * SolidChance.noise(x * 0.6, y * 0.6,
      7)) / 0.8));
  }
  private brook(): void {
    for (let i = 0; i + 1 < ForestGround.brook.length; i++) {
      this.of.hung({ many: [8, 9], stuff: 'pool', out: [0, 0, 1], whole: true, shade: 109, worn: ForestLands.deep,
        at: ForestLands.along.bind(ForestLands, i) });
    }
  }
  private static deep(this: void, x: number, y: number): number {
    return Math.max(0, Math.min(1, (ForestGround.water - ForestLie.one.high(x, y)) * 1.5));
  }
  // On the brook's own sheet: across, and so far down the nth piece of it.
  private static along(nth: number, a: number, b: number): V {
    const [c, d, e, f] = [this.at(nth), this.at(nth + 1), this.square(nth), this.square(nth + 1)], out = (0.5 - a) * 9;
    const [x, y] = [0, 1].map(k => c[k]! + (d[k]! - c[k]!) * b + (e[k]! + (f[k]! - e[k]!) * b) * out) as [number,
      number];
    return [x, y, ForestGround.water];
  }
  private static at(i: number): U {
    const all = ForestGround.brook;
    return all[Math.max(0, Math.min(all.length - 1, i))]!;
  }
  // The way across it at one of its places.
  private static square(i: number): U {
    const [p, q] = [this.at(i - 1), this.at(i + 1)], long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [-(q[1] - p[1]) / long, (q[0] - p[0]) / long];
  }
}
