import { court } from './court-measures';
import { Masonry } from './masonry';
import { SolidLamp } from './solid-lamp';
import type { Line, U } from './solid-types';
import type { Solids } from './solids';

// What a court of the palace is gone about on, and what stands there: its floor, the basin in the middle of that,
// clipped trees in pots, and the lamp in the arch.
export class CourtFloor {
  private static readonly basin: Line = [[1.68, 0], [1.68, 0.07], [1.58, 0.1], [1.54, 0.14], [1.54, 0.24], [1.64, 0.28],
    [1.66, 0.34], [1.62, 0.37], [1.36, 0.37], [1.32, 0.34], [1.32, 0.1], [0, 0.1]];
  private static readonly bowl: Line = [[0.24, 0], [0.24, 0.12], [0.13, 0.2], [0.1, 0.36], [0.14, 0.48], [0.11, 0.56],
    [0.18, 0.62], [0.38, 0.68], [0.48, 0.77], [0.5, 0.82], [0.45, 0.83], [0.38, 0.77], [0, 0.74]];
  private static readonly pot: Line = [[0.2, 0], [0.24, 0.04], [0.3, 0.3], [0.34, 0.44], [0.36, 0.5], [0.3, 0.5],
    [0.28, 0.42], [0, 0.42]];
  private static readonly clipped: Line = [[0.04, 0.4], [0.05, 0.62], [0.27, 0.68], [0.33, 0.82], [0.31, 1.05],
    [0.25, 1.35], [0.17, 1.66], [0.08, 1.92], [0, 2.02]];
  private readonly masonry: Masonry;
  constructor(private readonly of: Solids) { this.masonry = new Masonry(of); }
  put(): void { this.paved(); this.basin(); this.trees(); this.lamp(); }
  // Wide flags in even rows, and along the way through, from the arch to the gate, a strip of smaller dark ones.
  private paved(): void {
    const { of } = this, { from, to, south, mouth: { x, half } } = court, deep = 1.25;
    of.piece({ at: [(from + to) / 2, south / 2 - 0.5, -0.3], half: [(to - from) / 2, south / 2 + 0.5, 0.2],
      stuff: 'dirt', round: 0, shade: 0.8 });
    for (let y = -1, k = 0; y < south - 0.1; y += deep, k++) {
      for (const [a, b] of y > 3.7 ? [[from - k % 2 * 0.8, x - half], [x + half, to]] as const : []) {
        this.flags([a, b], [y, y + deep], [1.45, 1.75], 1.25);
      }
      for (const a of [y, y + deep / 2]) { this.flags([x - half, x + half], [a, a + deep / 2], [0.8, 0.9], 0.92); }
    }
  }
  private flags([from, to]: U, [a, b]: U, long: U, shade: number): void {
    const { of, of: { chance: r } } = this;
    this.masonry.row(from, to, long, (c, d) => {
      of.piece({ at: [(c + d) / 2, (a + b) / 2, -0.1 + r.of(-0.012, 0.008)],
        half: [(d - c) / 2 - r.of(0.008, 0.016), (b - a) / 2 - r.of(0.008, 0.016), 0.1], round: 0.032, rough: 0.014,
        fine: 1, stuff: 'paving', shade: shade * r.of(0.88, 1.12), ways: Masonry.tilted(of, 0.004) });
    });
  }
  private basin(): void {
    const { of } = this, { basin: { at: [x, y] } } = court, { basin, bowl } = CourtFloor;
    of.turned([x, y, 0], [[2.05, 0], [2.05, 0.06], [2, 0.09], [1.5, 0.09]], 'paving', { sides: 48, shade: 1.45 });
    of.turned([x, y, 0.08], basin, 'wall', { sides: 48, shade: 1.35 });
    of.turned([x, y, 0], [[1.33, 0.38], [0, 0.381]], 'pool', { sides: 32, cast: false });
    of.turned([x, y, 0.3], bowl, 'wall', { sides: 24, shade: 1.4 });
    of.turned([x, y, 1.1], [[0.44, 0], [0, 0.001]], 'pool', { sides: 20, cast: false });
  }
  private trees(): void {
    const { of, of: { chance: r } } = this, { pot, clipped } = CourtFloor;
    for (const at of court.trees) {
      of.turned(at, pot, 'clay', { shade: r.of(0.85, 1.05) });
      of.turned(at, clipped.map(([a, b]) => [a * 1.12, b]), 'leaf', { sides: 16, shade: r.of(0.9, 1.15) });
    }
  }
  private lamp(): void {
    const { lamp: [x, y, z], lip } = court, lamp = new SolidLamp(this.of);
    lamp.iron([x, lip - 0.4, z + 1], [x, y + 0.06, z + 1], 0.05);
    lamp.iron([x, y, z + 1], [x, y, z + 0.6], 0.03);
    lamp.put([x, y, z]);
  }
}
