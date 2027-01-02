import { ForestGround } from '../../src/topology/road/forest-ground';
import { ForestPlan } from '../../src/topology/road/forest-plan';
import { ForestLie } from './forest-lie';
import { SolidChance } from './solid-chance';
import { SquaredBody } from './solid-body';
import type { U, V } from './solid-types';
import { Ways } from './solid-ways';
import type { Solids } from './solids';

// What stands on the forest road, in plain masses at its true size (DR-757): the bridge over the ravine, the stones
// through the brook, and the hedges of the fields.
export class ForestThings {
  // The arch of the bridge: the row that its middle is at, how wide and how high it is from there, and where it springs.
  private static readonly arch = { middle: 228.5, half: 6.5, high: 4.6, from: -1 } as const;
  constructor(private readonly of: Solids) {}
  put(): void { this.bridge(); this.stones(); this.hedges(); }
  // How high the stone begins at a row of squares: over the arch, or from under the ground.
  private static under(x: number): number {
    const { middle, half, high, from } = this.arch, by = (x - middle) / half;
    return Math.abs(by) < 1 ? from + high * Math.sqrt(1 - by * by) : -3.2;
  }
  private bridge(): void {
    const { of, of: { chance: r } } = this, { from, to, half } = ForestGround.bridge, y = 27, wide = half + 0.55;
    const deck = (x: number): number => ForestGround.height(x, y), each = 0.5;
    for (let x = from - 1; x < to + 1; x += each) {
      const at = x + each / 2, low = ForestThings.under(at), top = deck(Math.max(from + 0.1, Math.min(to - 0.1, at))) - 0.16;
      of.piece({ at: [at, y, (low + top) / 2], half: [each / 2, wide - 0.06, (top - low) / 2], stuff: 'wall', round: 0, fine: 2.5,
        shade: 0.85, whole: true });
    }
    for (let x = from - 0.9; x < to + 0.8; x += 0.94) {
      const up = deck(Math.max(from + 0.1, Math.min(to - 0.1, x + 0.47)));
      for (const [a, b] of [[-half, -0.55], [-0.5, 0.75], [0.8, half]] as const) {
        of.piece({ at: [x + 0.47, y + (a + b) / 2, up - 0.1 + r.of(-0.01, 0.01)], half: [0.45, (b - a) / 2 - 0.02, 0.1], stuff: 'paving',
          round: 0.04, rough: 0.02, fine: 1.2, shade: r.of(0.95, 1.2), whole: true });
      }
      for (const side of [-1, 1]) {
        of.piece({ at: [x + 0.47, y + side * (half + 0.3), up + 0.35], half: [0.46, 0.24, 0.55], stuff: 'wall', round: 0.04, rough: 0.02,
          fine: 1, shade: r.of(0.95, 1.15) });
        of.piece({ at: [x + 0.47, y + side * (half + 0.3), up + 0.98], half: [0.47, 0.32, 0.09], stuff: 'wall', round: 0.04, fine: 1,
          shade: r.of(1.15, 1.35) });
      }
    }
    this.ring(wide); this.mortar();
  }
  // What is seen between its stones: under the paving, and within both walls.
  private mortar(): void {
    const { from, to, half } = ForestGround.bridge, long = to - from + 1.8, x = (a: number): number => from - 0.9 + a * long;
    const up = (a: number): number => ForestGround.height(Math.max(from + 0.1, Math.min(to - 0.1, x(a))), 27);
    const look = { many: [24, 1], stuff: 'wall', shade: 0.55, whole: true } as const;
    this.of.hung({ ...look, out: [0, 0, 1], at: (a, b) => [x(a), 27 + (b * 2 - 1) * (half + 0.3), up(a) - 0.035] });
    for (const side of [-1, 1]) {
      this.of.hung({ ...look, at: (a, b) => [x(a), 27 + side * (half + 0.3), up(a) - 0.2 + b * 1.15] });
    }
  }
  // The stones of its arch, which stand out a little on both sides.
  private ring(wide: number): void {
    const { middle, half, high, from } = ForestThings.arch, many = 21;
    for (let i = 0; i < many; i++) {
      const turn = (i + 0.5) / many * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)], long = Math.hypot(high * c, half * s);
      const on = [c * high / long, 0, s * half / long] as const;
      for (const side of [-1, 1]) {
        this.of.piece({ at: [middle + c * half + on[0] * 0.28, 27 + side * wide, from + s * high + on[2] * 0.28],
          half: [0.4, 0.14, 0.34], ways: [[-on[2], 0, on[0]], [0, 1, 0], on], stuff: 'wall', round: 0.04, rough: 0.02,
          shade: this.of.chance.of(1.1, 1.4), whole: true });
      }
    }
  }
  // Two rows of them, broad and flat, a step apart.
  private stones(): void {
    const { chance: r } = this.of;
    for (let i = 0; i < 9; i++) {
      for (const side of [-1, 1]) {
        const x = 219.3 + i * 1.15 + side * 0.28, size = r.of(0.56, 0.68);
        this.of.turned([x, 54.35 + side * 0.62, -3.4], [[size * 1.1, 0], [size, 1], [size * 0.9, 1.12], [0, 1.15]], 'rock',
          { sides: 9, shade: r.of(1, 1.3) });
      }
    }
  }
  // Each is of one piece from end to end, uneven all over, and goes down round at its ends.
  private hedges(): void {
    for (const line of ForestPlan.hedges) {
      const long = line.slice(1).map(([c, d], i) => Math.hypot(c - line[i]![0], d - line[i]![1]));
      const whole = long.reduce((a, b) => a + b, 0), middle = ForestThings.along.bind(undefined, line, long);
      const foot = (b: number): V => { const [x, y] = middle(b * whole); return [x, y, ForestLie.one.high(x, y)]; };
      this.of.hung({ many: [14, Math.ceil(whole / 0.55)], stuff: 'leaf', cast: true, shade: 0.9, whole: true, about: foot,
        at: (a, b) => {
          const s = Math.max(0, Math.min(1, b)) * whole, [x, y, z] = foot(Math.max(0, Math.min(1, b))), { noise } = SolidChance;
          const near = Math.min(1, Math.min(s, whole - s) / 0.7), end = Math.sqrt(Math.max(0.0004, 1 - (1 - near) ** 2));
          const turn = (a - 0.25) * 2 * Math.PI, [c, n] = [Math.cos(turn), Math.sin(turn)];
          const out = (0.62 / (Math.abs(c) ** 4 + Math.abs(n) ** 4) ** 0.25) * (1 + 0.2 * noise(s * 0.9, c * 1.6 + 4, n * 1.6)
            + 0.1 * noise(s * 2.3, c * 4, n * 4)) * end;
          const [p, q] = [middle(s - 0.1), middle(s + 0.1)], far = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          return [x - (q[1] - p[1]) / far * c * out, y + (q[0] - p[0]) / far * c * out, z + 0.72 * end + n * out * 1.55];
        } });
      for (let s = 0.7; s < whole - 0.7; s += 0.7) {
        const [x, y] = middle(s);
        this.of.bodies.push(new SquaredBody([x, y, ForestLie.one.high(x, y) + 0.6], [0.5, 0.5, 0.9], Ways.plain));
      }
    }
  }
  // Where one is so far along a line, by how long each part of it is.
  private static along(this: void, line: readonly U[], long: readonly number[], far: number): U {
    let [i, left] = [0, Math.max(0, far)];
    while (i < long.length - 1 && left > long[i]!) { left -= long[i]!; i++; }
    const [[a, b], [c, d]] = [line[i]!, line[i + 1]!], t = Math.min(1, left / long[i]!);
    return [a + (c - a) * t, b + (d - b) * t];
  }
}
