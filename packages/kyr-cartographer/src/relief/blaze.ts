import type { Colour } from './brush';
import { Glass } from './glass/glass';
import type { Sheet } from './sheet';
import { Surface } from './surface';
import type { Lamp } from './thing-brush';

// The flame of a fire on its coals, laid on the finished picture as light: tongues that lean and part, white at the
// root, and red where they end.
export class Blaze {
  static over(rgba: Uint8ClampedArray, { unit, wide, tall, from }: Sheet, lamps: readonly Lamp[]): void {
    for (const { x, y, fire } of lamps) {
      if (!fire) { continue; }
      const cx = (x - from.left) * unit, foot = (y - from.top - fire.high * Surface.rise) * unit;
      const r = fire.wide * unit, high = r * 2.9;
      for (let j = Math.max(0, Math.floor(foot - high * 1.25)); j < Math.min(tall, foot + r * 0.5); j++) {
        for (let i = Math.max(0, Math.floor(cx - 1.5 * r)); i < Math.min(wide, cx + 1.5 * r); i++) {
          const aside = (i + 0.5 - cx) / r, root = foot + 0.34 * r * Math.sqrt(Math.max(0, 1 - aside * aside));
          const much = this.at(aside, (root - j - 0.5) / high);
          if (much > 0.01) { this.add(rgba, (j * wide + i) * 4, much); }
        }
      }
    }
  }
  // How hot it is so far aside, and so far up it, of one.
  private static at(x: number, up: number): number {
    let sum = 0;
    for (let k = 0; k < 6; k++) {
      const tall = 0.5 + 0.55 * (1 - Math.abs(k - 2.5) / 3.4) + 0.16 * Glass.hand(k, 41);
      const t = (up + 0.1 - 0.05 * Glass.hand(k, 42)) / tall;
      if (t <= 0 || t >= 1) { continue; }
      const at = (k - 2.5) * 0.27 * (1 - 0.55 * t) + 0.16 * Math.sin(t * 5.2 + k * 2.1) * t;
      const half = 0.34 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.8)) ** 0.8 * (1 - t) ** 0.35;
      const off = Math.abs(x - at) / half;
      if (off < 1) { sum += (1 - off * off) ** 1.5 * (1 - t) ** 0.55 * 0.75 * Math.min(1, 0.35 + t * 5); }
    }
    return sum;
  }
  private static add(rgba: Uint8ClampedArray, q: number, much: number): void {
    const light: Colour = [much * 1.9, much ** 1.7 * 0.62, much ** 3.2 * 0.12];
    for (let k = 0; k < 3; k++) {
      const was = (rgba[q + k]! / 255) ** 2.2;
      rgba[q + k] = 255 * (1 - (1 - Math.min(1, was)) * Math.exp(-light[k]! * 1.3)) ** (1 / 2.2);
    }
  }
}
