import { grove } from './grove-measures';
import type { Leafage } from './leafage';
import type { Solids } from './solids';

// What the grove ends in at its two sides, so that it is a room of the gardens: a clipped hedge, open where a way goes
// out, and a row of tall dark trees behind that.
export class GroveEdges {
  private static readonly hedges = [[-1.5, 0, 15.5, 22], [-1.5, 0, 25, 30.5], [-1.5, 1, 7.6, 9], [-1.5, 1, 12, 15],
    [-1.5, 2, 0.8, 6.9],
    [21.5, 0, 16, 22], [21.5, 0, 25, 30.5], [21.5, 1, 7.6, 15], [21.5, 2, 0.8, 6.9]] as const;
  private static readonly trees = [[-3.6, 0, 17.2], [-3.9, 0, 20.6], [-3.5, 0, 26.6], [-3.9, 0, 29.8], [-3.5, 1, 8],
    [-3.8, 1, 13.4], [-3.4, 2, 1.8], [-3.8, 2, 5.2],
    [24.6, 0, 17.4], [24.3, 0, 20.8], [24.6, 0, 26.4], [24.2, 0, 29.6], [24.5, 1, 8.6], [24.2, 1, 12.4],
      [24.5, 2, 1.6], [24.2, 2, 5]] as const;
  constructor(private readonly of: Solids, private readonly leaves: Leafage) {}
  put(): void {
    for (const [x, nth, from, to] of GroveEdges.hedges) { this.hedge(x, grove.terraces[nth]!.up, from, to); }
    for (const [x, nth, y] of GroveEdges.trees) { this.tree(x, y, grove.terraces[nth]!.up); }
    for (const [from, to] of [[-10.6, -5.4], [26.4, 31.6]] as const) { this.wood(from, to); }
  }
  private hedge(x: number, up: number, from: number, to: number): void {
    const { of, leaves, leaves: { chance: r } } = this, tall = 1.45, half = 0.5;
    of.piece({ at: [x, (from + to) / 2, up + tall / 2 - 0.1], half: [half - 0.08, (to - from) / 2 - 0.08, tall / 2], stuff: 'grass', shade: 0.45, round: 0.1, whole: true });
    for (let y = from + 0.2; y < to; y += 0.3) {
      for (let k = 0; k < 4; k++) {
        const across = -half + (k + 0.5) / 4 * half * 2;
        leaves.put({ kind: k % 2 ? 'mass' : 'ragged', at: [x + across + r.of(-0.06, 0.06), y + r.of(-0.1, 0.1), up + tall + r.of(-0.06, 0.06)], size: r.of(0.26, 0.36),
          turn: r.of(0, 6.28), hue: r.of(0.2, 0.42), free: 0.25, shade: r.of(0.7, 0.95) });
      }
    }
    // The end that the eye looks at, and the side to the grove.
    for (let i = 0; i < 16; i++) {
      leaves.put({ kind: 'ragged', at: [x + r.of(-half, half), to, up + r.of(0.1, tall)], size: r.of(0.24, 0.34), turn: r.of(0, 6.28), hue: r.of(0.15, 0.35), free: 0.25,
        shade: r.of(0.45, 0.7) });
    }
  }
  // Past that the old wood goes on, of which only the tops are seen.
  private wood(from: number, to: number): void {
    const { leaves, leaves: { chance: r } } = this;
    for (let x = from; x <= to; x += 2.6) {
      for (let y = 1; y < 33; y += 2.5) {
        const up = y < 6.9 ? 6.8 : y < 15 ? 3.4 : 0, high = up + r.of(2.2, 3.4), hue = r.of(0.1, 0.5),
          [p, q] = [x + r.of(-0.7, 0.7), y + r.of(-0.6, 0.6)];
        for (let i = 0; i < 15; i++) {
          const turn = i * 2.4, out = Math.sqrt((i + 0.5) / 15);
          leaves.put({ kind: i % 2 ? 'mass' : 'ragged', at: [p + Math.cos(turn) * out * 1.35, q + Math.sin(turn) * out * 1.1, high + 1.2 * (1 - out * out)], size: r.of(0.75, 1.05),
            turn: r.of(0, 6.28), hue: hue + r.of(-0.08, 0.08), free: 0.8, shade: 0.95 - 0.4 * out });
        }
      }
    }
  }
  // Narrow, and pointed, and closed down to the ground.
  private tree(x: number, y: number, up: number): void {
    const { leaves, leaves: { chance: r } } = this, tall = r.of(4.6, 6), wide = r.of(0.95, 1.2), hue = r.of(0.05, 0.25);
    for (let i = 0; i < 70; i++) {
      const h = (i / 70) ** 1.1, out = wide * Math.min(1, 0.55 + h * 2.5) * (1 - h) ** 0.65, turn = i * 2.4;
      leaves.put({ kind: i % 3 ? 'ragged' : 'spray', at: [x + Math.cos(turn) * out * 0.8, y + Math.sin(turn) * out * 0.7, up + 0.2 + h * tall], size: r.of(0.42, 0.62) * (1.1 - 0.5 * h),
        turn: r.of(-0.5, 0.5) + Math.PI * (i % 3 ? 0 : 1), hue: hue + r.of(-0.05, 0.12), free: 0.5 + h,
          shade: 0.5 + 0.35 * h + r.of(0, 0.2) });
    }
  }
}
