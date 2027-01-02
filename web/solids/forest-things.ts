import { ForestGround } from '../../src/topology/road/forest-ground';
import { ForestPlan } from '../../src/topology/road/forest-plan';
import { ForestRoad } from '../../src/topology/road/forest-road';
import { ForestLie } from './forest-lie';
import type { Solids } from './solids';

// What stands on the forest road, in plain masses at its true size (DR-757): the bridge over the ravine, the stones
// through the brook, the hedges of the fields, and the trunks.
export class ForestThings {
  // The arch of the bridge: the row that its middle is at, how wide and how high it is from there, and where it springs.
  private static readonly arch = { middle: 228.5, half: 6.5, high: 4.6, from: -1 } as const;
  constructor(private readonly of: Solids) {}
  put(): void { this.bridge(); this.stones(); this.hedges(); this.trunks(); }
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
    this.ring(wide);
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
  private hedges(): void {
    const { of } = this, { chance: r } = of, lie = ForestLie.one;
    for (const line of ForestPlan.hedges) {
      for (let i = 0; i + 1 < line.length; i++) {
        const [[a, b], [c, d]] = [line[i]!, line[i + 1]!], long = Math.hypot(c - a, d - b), many = Math.ceil(long / 1.5);
        const way = [(c - a) / long, (d - b) / long, 0] as const;
        for (let k = 0; k < many; k++) {
          const t = (k + 0.5) / many, [x, y] = [a + (c - a) * t, b + (d - b) * t], high = r.of(0.85, 1.05);
          of.piece({ at: [x, y, lie.high(x, y) + high - 0.35], half: [long / many / 2 + 0.12, r.of(0.5, 0.62), high],
            ways: [way, [-way[1], way[0], 0], [0, 0, 1]], stuff: 'leaf', round: 0.22, rough: 0.07, fine: 0.9, shade: r.of(0.75, 1.1) });
        }
      }
    }
  }
  private trunks(): void {
    for (const [x, y, t, kind] of ForestPlan.trunks) {
      const tall = ForestRoad.tall[kind], foot = ForestLie.one.high(x, y) - 0.5;
      this.of.turned([x, y, foot], [[t * 1.3, 0], [t * 1.18, 0.55], [t, 1.3], [t * 0.9, 0.5 + tall * 0.5], [t * 0.78, 0.5 + tall],
        [0, 0.52 + tall]], 'bark', { sides: t > 1 ? 14 : 8, shade: kind === 'beech' ? 1.5 : 1 });
    }
  }
}
