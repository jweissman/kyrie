import { AirSheets } from './air-sheets';
import { GroveGround } from './grove-ground';
import { grove, type Terrace } from './grove-measures';
import { SolidChance } from './solid-chance';
import type { Leafage, Leafy } from './leafage';
import type { U, V } from './solid-types';

type Plot = readonly [number, number, number, number];

// What grows on the terraces of the grove, which is otherwise on each: ferns and flowers in the shade below; roses and
// low box about the middle one; thin grass and little else on the rock at the top. And what hangs over them in the air.
export class GroveGrown {
  constructor(private readonly leaves: Leafage) {}
  put(): void { this.grass(); this.ferns(); this.flowers(); this.loose(); this.bushes(); this.trailing(); }
  // Where nothing grows: on a path, in the water, under a trunk or on a stair.
  private static bare(this: void, terrace: Terrace, x: number, y: number): boolean {
    const { tree: [p, q], stairs, hollow } = grove, { up, lip } = terrace;
    return GroveGround.off(up, x, y) < 0.72 || GroveGround.cut(terrace, x, y) > -0.3 || y > lip - 0.1
      || !up && (Math.hypot(x - p, y - q) < 1.8 || y < 15.5 && x > -6 || y < 16 && x > hollow.from - 1 && x < hollow.to)
      || stairs.some(({ at: [l, t, w, h] }) => x > l - 0.3 && x < l + w + 0.3 && y > t - 0.2 && y < t + h + 0.2);
  }
  private strewn(nth: number, many: number, plot: Plot, look: Omit<Leafy, 'at' | 'size'> & { size: U }): void {
    const terrace = grove.terraces[nth]!, { noise } = SolidChance;
    // It stands close in some places, and in others not at all.
    this.leaves.strewn(many, plot, { ...look, up: terrace.up }, (x, y) => GroveGrown.bare(terrace, x, y)
      || look.kind === 'tuft' && noise(x * 0.55, y * 0.7, 20 + nth) < 0.08);
  }
  private grass(): void {
    this.strewn(0, 7600, [-4, 15.4, 30, 17], { kind: 'tuft', size: [0.08, 0.2], hue: 0.56, free: 1 });
    this.strewn(1, 3200, [-4, 7.4, 30, 7.8], { kind: 'tuft', size: [0.07, 0.15], hue: 0.68, free: 1 });
    this.strewn(2, 2400, [-4, 1, 30, 6], { kind: 'tuft', size: [0.09, 0.19], hue: 0.9, free: 1.2 });
  }
  private ferns(): void {
    const { leaves, leaves: { chance: r } } = this;
    for (const [x, y, z] of [[9, 20.4, 0], [8.9, 18.4, 0], [10.2, 20.9, 0], [17.3, 17, 0], [16.2, 21.4, 0],
      [19.5, 18.6, 0], [6.9, 16.2, 0], [20.9, 17, 0],
      [0.4, 17, 0], [10.4, 8.3, 3.4], [15.7, 8.4, 3.4], [10.2, 10.8, 3.4], [15.9, 10.7, 3.4], [9.8, 1.9, 6.8],
        [16.2, 2.2, 6.8]] as const) {
      for (let i = 0; i < 3; i++) {
        leaves.put({ kind: 'fern', at: [x + r.of(-0.4, 0.4), y + r.of(-0.3, 0.3), z], size: r.of(0.38, 0.6), hue: r.of(0.3, 0.6), free: 0.9 });
      }
    }
  }
  private flowers(): void {
    for (const [nth, many, plot, hue] of [[0, 60, [0, 24.9, 7, 3], 0.2], [0, 46, [10, 25, 5.6, 3], 0.85],
      [0, 24, [9.5, 21, 3, 1], 0.1], [0, 30, [20.4, 25, 4, 3], 0.75],
      [1, 46, [3.4, 13.6, 7, 1.3], 0.95], [1, 40, [14.6, 13.7, 7, 1.2], 0.95], [1, 26, [8, 8, 2.4, 3], 0.15],
        [1, 20, [19.6, 9, 2.4, 4], 0.8], [2, 22, [14.6, 4, 3, 2.4], 0.05],
      [2, 16, [8, 2.4, 2, 2], 0.05]] as const) {
      this.strewn(nth, many, plot, { kind: 'flowers', size: nth === 1 ? [0.2, 0.3] : [0.18, 0.32], hue, free: 0.9 });
    }
  }
  private loose(): void {
    const { leaves, leaves: { chance: r } } = this;
    leaves.strewn(90, [-2, 19, 24, 9], { kind: 'petal', size: [0.045, 0.075], up: 0.035, hue: 0.12, free: 0 });
    leaves.strewn(120, [-1, 18.5, 11, 8], { kind: 'leaf', size: [0.06, 0.12], up: 0.03, hue: 1, free: 0 });
    leaves.strewn(150, [-4, 18, 14, 11], { kind: 'petal', size: [0.05, 0.08], hue: 0.14, free: 2 });
    // On the water (GroveWater.course), from the spring and down all three falls: free below nothing, and
    // lower yet for its shadow.
    for (let i = 0; i < 46; i++) {
      const one = { kind: i % 6 ? 'petal' : 'leaf', at: [13, 9, i / 46], size: r.of(0.05, 0.085), turn: r.of(0, 6.28) } as const;
      leaves.put({ ...one, hue: i % 6 ? r.of(0, 0.5) : 1, free: -1, shade: r.of(0.9, 1.2) });
      leaves.put({ ...one, free: -2, shade: 0.01 });
    }
  }
  // What closes it in on the side of the eye and at its ends: one in blossom, which the wind comes over first, and
  // dark ones.
  private bushes(): void {
    for (const [at, wide, high, flowers] of [[[1, 27.6, 0], 1.6, 1.5, 1],
      [[8.6, 29.2, 0], 2.2, 1.1, 0], [[15, 29.6, 0], 2, 1, 0], [[8.6, 7.9, 3.4], 0.9, 0.9,
        2]] as const) { this.bush(at, [wide, high], flowers); }
  }
  // flowers: none, white or red.
  private bush([x, y, z]: V, [wide, high]: U, flowers: 0 | 1 | 2): void {
    const { leaves, leaves: { chance: r } } = this;
    for (let i = 0; i < 16 * wide; i++) {
      const turn = r.next() * 6.28, out = Math.sqrt(r.next());
      const at: V = [x + Math.cos(turn) * out * wide, y + Math.sin(turn) * out * wide * 0.7,
        z + high * (1 - out * out * 0.75) * r.of(0.3, 1)];
      leaves.put({ kind: i % 2 ? 'mass' : 'ragged', at, size: r.of(0.5, 0.85) * Math.min(1, wide / 1.4), turn: r.of(0, 6.28), hue: r.of(0.15, 0.5), free: 0.9,
        shade: r.of(0.6, 0.95) });
      if (flowers || i % 7 === 0) {
        leaves.put({ kind: 'flowers', at: [at[0], at[1] + 0.3, at[2] - 0.2], size: r.of(0.28, 0.42), hue: flowers === 1 ? 0.1 : 0.9, free: 1, shade: 1.05 });
      }
    }
  }
  // Over the edge of each terrace something green hangs down the rock.
  private trailing(): void {
    const { leaves, leaves: { chance: r } } = this;
    for (const [lip, up] of [[15.45, 3.3], [7.35, 6.7]] as const) {
      for (let x = r.of(-4, -3); x < 26; x += r.of(0.6, 2.4)) {
        if (Math.abs(x - grove.fall) < 1.6 || grove.stairs.some(({ at: [l, , w], foot }) => Math.abs(foot
          + grove.rise - up) < 0.3
          && x > l - 0.7 && x < l + w + 0.7)) { continue; }
        const long = r.of(0.5, 1.9), wide = r.of(0.25, 0.7), hue = r.of(0.25, 0.6);
        for (let i = 0; i < 9 + 9 * long; i++) {
          const down = r.next();
          leaves.put({ kind: i % 5 === 0 ? 'ragged' : 'spray', at: [x + r.of(-wide, wide) * (1 - 0.7 * down), lip + r.of(0.1, 0.4), up - down * long],
            size: r.of(0.2, 0.34) * (1.1 - 0.4 * down), turn: r.of(-0.5, 0.5), hue: hue + r.of(-0.1, 0.1),
              free: 0.6 + down, shade: r.of(0.75, 1.1) });
        }
      }
    }
  }
  // Water from the rock to the highest pool, and from each to the next; and the mist, thickest at the foot of a fall.
  static sheets(sun: V): Float32Array {
    const air = new AirSheets(sun), { fall: x, water, terraces } = grove;
    for (const [y, top, foot, half, lean] of [[1, 10.2, 6.7, 0.42, 0.5], [7.2, 6.72, 3.26, 0.8, 0.6],
      [15.4, 3.34, water, 1, 0.6]] as const) {
      for (const [side, wide, fast] of [[0, 1, 1.5], [0.1, 0.8, 1.9]] as const) { air.fall([x + side, y + side],
        [top, foot], half * 1.5 * wide, [0.95, fast, lean]); }
    }
    for (const { runs, up } of terraces) {
      for (const [x, y, size] of grove.stones.filter(s => s[3] === up)) { if (runs.length) { air.wake([x, y,
        up + water + 0.02], size); } }
    }
    for (const { pool: [a, b], up } of [...terraces].reverse()) {
      const much = up === 0 ? 1 : up < 5 ? 0.7 : 0.45;
      // It stands at the foot of the fall and goes off along the sides, and the middle of the pool is clear.
      for (const [dx, dy, z, long, wide, thick] of [[0, -1.9, 0.9, 2.4, 1.1, 0.42], [0.8, -1.7, 1.2, 2.2, 1, 0.34],
        [-3.2, -0.6, 0.9, 2.4, 1.2, 0.08], [3.4, 0.4, 0.9, 2.6, 1.2, 0.07], [-3.6, 2.2, 1, 3.4, 1.4, 0.07],
        [2.4, 3.8, 1.1, 4.4, 1.5, 0.08]] as const) {
        if (up > 5 && dy < -1) { continue; }
        air.mist([a + dx, b + dy, up + z], [long * (0.6 + 0.4 * much), wide], thick * much);
      }
    }
    return air.sheets;
  }
}
