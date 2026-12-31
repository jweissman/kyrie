import { Chance } from '../chance';

// Unevenness, of a kind that never shows a seam: a small square of it, laid side by side over the whole picture.
export class Grain {
  private static readonly made = new Map<string, Grain>();
  private readonly at: Float32Array;
  private readonly size: number;
  // step: how many points from one height of it to the next.
  private constructor(step: number, which: number, soft: number) {
    const n = Math.max(5, Math.round(230 / step)), hand = new Chance(`grain ${which}`);
    this.size = Math.max(8, Math.round(n * step));
    this.at = new Float32Array(this.size ** 2);
    const heights = Array.from({ length: n * n }, (_, i) => {
      const own = hand.at(i % n, Math.floor(i / n));
      return soft < 1 ? 0.5 + (own - 0.5) * soft : own;
    });
    for (let y = 0; y < this.size; y++) {
      const v = y * n / this.size, j = Math.floor(v), t = Grain.eased(v - j), over = j * n, under = (j + 1) % n * n;
      for (let x = 0; x < this.size; x++) {
        const u = x * n / this.size, i = Math.floor(u), s = Grain.eased(u - i), k = (i + 1) % n;
        const a = heights[over + i]!, b = heights[under + i]!;
        const c = a + (heights[over + k]! - a) * s, d = b + (heights[under + k]! - b) * s;
        this.at[y * this.size + x] = c + (d - c) * t;
      }
    }
  }
  private static eased(t: number): number { return t * t * (3 - 2 * t); }
  // soft: how much of its unevenness is left, of one.
  static of(step: number, which: number, soft = 1): Grain {
    const by = Math.max(1.5, Math.round(step * 2) / 2), key = `${by} ${which} ${soft}`, had = this.made.get(key);
    if (had) { return had; }
    const grain = new Grain(by, which, soft);
    if (this.made.size > 40) { this.made.clear(); }
    this.made.set(key, grain);
    return grain;
  }
  // One point of it alone, however far along and down.
  point(x: number, y: number): number {
    const { at, size } = this;
    return at[(y % size + size) % size * size + (x % size + size) % size]!;
  }
  // One row of it, as wide as the picture, each point from 0 to 1. off: how far along it the picture begins, less than
  // nothing where that is before it.
  read(y: number, row: Float32Array, off = 0): Float32Array {
    const { at, size } = this, from = (y % size + size) % size * size, before = (off % size + size) % size;
    for (let x = -before; x < row.length; x += size) {
      const skip = Math.max(0, -x);
      row.set(at.subarray(from + skip, from + Math.min(size, row.length - x)), x + skip);
    }
    return row;
  }
}
