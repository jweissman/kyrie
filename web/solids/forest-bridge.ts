import { ForestGround } from '../../src/topology/road/forest-ground';
import type { Finish, V } from './solid-types';
import type { Solids } from './solids';

// The bridge that the forest road goes over its ravine by: of stone, with one arch and a low wall on either side.
export class ForestBridge {
  // The row of squares that its middle is at.
  private static readonly row = 27;
  // The arch: the column that its middle is at, how wide and how high it is from there, and where it springs.
  private static readonly arch = { middle: 228.5, half: 6.5, high: 4.6, from: -1 } as const;
  constructor(private readonly of: Solids) {}
  put(): void { this.core(); this.stones(); this.ring(); this.mortar(); }
  // How high the stone begins at a column of squares: over the arch, or from under the ground.
  private static under(x: number): number {
    const { middle, half, high, from } = this.arch, by = (x - middle) / half;
    return Math.abs(by) < 1 ? from + high * Math.sqrt(1 - by * by) : -3.2;
  }
  // How high one walks on it, and as high at its ends where its walls go on past them.
  private static deck(x: number): number {
    const { from, to } = ForestGround.bridge;
    return ForestGround.height(Math.max(from + 0.1, Math.min(to - 0.1, x)), this.row);
  }
  private core(): void {
    const { from, to, half } = ForestGround.bridge, each = 0.5;
    for (let x = from - 1; x < to + 1; x += each) {
      const at = x + each / 2, low = ForestBridge.under(at), top = ForestBridge.deck(at) - 0.16;
      this.of.piece({ at: [at, ForestBridge.row, (low + top) / 2], half: [each / 2, half + 0.49, (top - low) / 2],
        stuff: 'wall', round: 0, fine: 2.5, shade: 0.85, whole: true });
    }
  }
  private stones(): void {
    const { of, of: { chance: r } } = this, { from, to, half } = ForestGround.bridge, { row } = ForestBridge;
    const paving = { stuff: 'paving', round: 0.04, rough: 0.02, fine: 1.2, whole: true } as const;
    const wall: Finish = { stuff: 'wall', round: 0.04, rough: 0.02, fine: 1 };
    for (let x = from - 0.43; x < to + 1.27; x += 0.94) {
      const up = ForestBridge.deck(x);
      for (const [a, b] of [[-half, -0.55], [-0.5, 0.75], [0.8, half]] as const) {
        of.piece({ ...paving, at: [x, row + (a + b) / 2, up - 0.1 + r.of(-0.01, 0.01)],
          half: [0.45, (b - a) / 2 - 0.02, 0.1], shade: r.of(0.95, 1.2) });
      }
      for (const y of [row - half - 0.3, row + half + 0.3]) {
        of.piece({ ...wall, at: [x, y, up + 0.35], half: [0.46, 0.24, 0.55], shade: r.of(0.95, 1.15) });
        of.piece({ ...wall, at: [x, y, up + 0.98], half: [0.47, 0.32, 0.09], shade: r.of(1.15, 1.35) });
      }
    }
  }
  // What is seen between its stones: under the paving, and within both walls.
  private mortar(): void {
    const { half } = ForestGround.bridge, look = { many: [24, 1], stuff: 'wall', shade: 0.55, whole: true } as const;
    this.of.hung({ ...look, out: [0, 0, 1], at: ForestBridge.bed.bind(ForestBridge) });
    for (const side of [-1, 1]) {
      this.of.hung({ ...look, at: ForestBridge.within.bind(ForestBridge, ForestBridge.row + side * (half + 0.3)) });
    }
  }
  private static along(a: number): number {
    const { from, to } = ForestGround.bridge;
    return from - 0.9 + a * (to - from + 1.8);
  }
  private static bed(a: number, b: number): V {
    const x = this.along(a);
    return [x, this.row + (b * 2 - 1) * (ForestGround.bridge.half + 0.3), this.deck(x) - 0.035];
  }
  private static within(y: number, a: number, b: number): V {
    const x = this.along(a);
    return [x, y, this.deck(x) - 0.2 + b * 1.15];
  }
  // The stones of its arch, which stand out a little on both sides.
  private ring(): void {
    const { middle, half, high, from } = ForestBridge.arch, many = 21, wide = ForestGround.bridge.half + 0.55;
    for (let i = 0; i < many; i++) {
      const turn = (i + 0.5) / many * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
      const long = Math.hypot(high * c, half * s), on = [c * high / long, 0, s * half / long] as const;
      for (const side of [-1, 1]) {
        this.of.piece({ at: [middle + c * half + on[0] * 0.28, ForestBridge.row + side * wide,
          from + s * high + on[2] * 0.28], half: [0.4, 0.14, 0.34], ways: [[-on[2], 0, on[0]], [0, 1, 0], on],
        stuff: 'wall', round: 0.04, rough: 0.02, shade: this.of.chance.of(1.1, 1.4), whole: true });
      }
    }
  }
}
