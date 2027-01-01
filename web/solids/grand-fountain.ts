import { grand } from './grand-measures';
import type { Line } from './solid-types';
import type { Solids } from './solids';

// The king's fountain: a wide basin on two steps, and two bowls on a stem over it, each of which runs over into that
// under it all about its rim.
export class GrandFountain {
  private static readonly basin: Line = [[3.05, 0], [3.05, 0.1], [2.92, 0.14], [2.9, 0.46], [3.04, 0.52], [3.06, 0.62],
    [3, 0.66], [2.74, 0.66], [2.7, 0.62], [2.7, 0.3]];
  private static readonly stem: Line = [[0.62, 0], [0.62, 0.5], [0.5, 0.56], [0.34, 0.7], [0.3, 1], [0.42, 1.2],
    [0.3, 1.34]];
  private static readonly upper: Line = [[0.3, 0], [0.24, 0.1], [0.17, 0.3], [0.17, 0.62], [0.26, 0.74]];
  private static readonly finial: Line = [[0.16, 0], [0.1, 0.12], [0.08, 0.3], [0.17, 0.42], [0.18, 0.52], [0.06, 0.66],
    [0, 0.7]];
  constructor(private readonly of: Solids) {}
  put(): void {
    const { of } = this, { fountain: [x, y] } = grand, { basin, stem, upper, finial } = GrandFountain;
    for (const [out, high] of [[3.7, 0.14], [3.38, 0.28]] as const) {
      of.turned([x, y, 0], [[out, 0], [out, high - 0.03], [out - 0.04, high], [2.6, high]], 'paving', { sides: 36,
        shade: 1.5 });
    }
    of.turned([x, y, 0.26], basin, 'wall', { sides: 44, shade: 1.6 });
    of.turned([x, y, 0], [[2.72, 0.76], [1.9, 0.761], [1, 0.762], [0, 0.763]], 'pool', { sides: 36, cast: false });
    of.turned([x, y, 0.4], stem, 'wall', { sides: 20, shade: 1.5 });
    this.bowl(1.5, 1.7); of.turned([x, y, 1.9], upper, 'wall', { sides: 16, shade: 1.5 });
    this.bowl(0.82, 2.6); of.turned([x, y, 2.78], finial, 'gold', { sides: 14 });
    this.falls(1.52, 1.94, 0.76); this.falls(0.84, 2.8, 1.92);
  }
  private bowl(out: number, z: number): void {
    const { of } = this, { fountain: [x, y] } = grand, deep = 0.26;
    of.turned([x, y, z], [[out * 0.2, 0], [out * 0.6, 0.06], [out * 0.9, 0.17], [out, deep - 0.05], [out, deep],
      [out * 0.94, deep], [out * 0.9, deep - 0.06]], 'wall', { sides: 36, shade: 1.6 });
    of.turned([x, y, z], [[out * 0.92, deep - 0.03], [out * 0.5, deep - 0.029], [0, deep - 0.028]], 'pool', { sides: 32,
      cast: false });
  }
  // What runs over a rim, a little outward as it goes down.
  private falls(out: number, from: number, to: number): void {
    const { of } = this, { fountain: [x, y] } = grand, high = from - to;
    of.turned([x, y, to], [0, 0.25, 0.5, 0.75, 1].map(t => [out + 0.16 * (1 - t * t), high * t] as const), 'fall',
      { sides: 36, cast: false });
  }
}
