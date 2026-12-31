import { Chance } from '../chance';

// Unevenness, of a kind that never shows a seam: a small square of it, laid side by side over the whole picture.
export class Grain {
  private static readonly made = new Map<string, Grain>();
  private readonly at: Float32Array;
  private readonly size: number;
  // step: how many points from one height of it to the next.
  private constructor(step: number, which: number) {
    const n = Math.max(5, Math.round(230 / step)), hand = new Chance(`grain ${which}`);
    this.size = Math.max(8, Math.round(n * step));
    this.at = new Float32Array(this.size ** 2);
    const heights = Array.from({ length: n * n }, (_, i) => hand.at(i % n, Math.floor(i / n)));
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
  static of(step: number, which: number): Grain {
    const by = Math.max(1.5, Math.round(step * 2) / 2), key = `${by} ${which}`, had = this.made.get(key);
    if (had) { return had; }
    const grain = new Grain(by, which);
    if (this.made.size > 40) { this.made.clear(); }
    this.made.set(key, grain);
    return grain;
  }
  // One row of it, as wide as the picture, each point from 0 to 1.
  read(y: number, row: Float32Array): Float32Array {
    const { at, size } = this, from = y % size * size;
    for (let x = 0; x < row.length; x += size) {
      row.set(at.subarray(from, from + Math.min(size, row.length - x)), x);
    }
    return row;
  }
}
