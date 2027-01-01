import type { Picture } from 'kyr-cartographer';

// A whole painting put together from its parts, clear where nothing has been put; to be cut into tiles, and made half
// the size.
export class Mosaic {
  constructor(readonly wide: number, readonly tall: number, readonly rgba = new Uint8ClampedArray(wide * tall * 4)) {}
  // A part of it, its corner at a point of the whole: only so much of the part as is told, from a point of its own.
  put({ rgba, wide }: Mosaic, [x, y]: readonly [number, number],
    [left, top, w, h]: readonly [number, number, number, number]): void {
    const across = Math.min(w, this.wide - x);
    for (let j = 0; j < Math.min(h, this.tall - y); j++) {
      const at = ((top + j) * wide + left) * 4;
      this.rgba.set(rgba.subarray(at, at + across * 4), ((y + j) * this.wide + x) * 4);
    }
  }
  // Nothing is left in a part of it, as far as it is in it.
  clear([x, y, w, h]: readonly [number, number, number, number]): void {
    const [left, right] = [Math.max(0, x), Math.min(this.wide, x + w)];
    if (right <= left) { return; }
    for (let j = Math.max(0, y); j < Math.min(this.tall, y + h); j++) {
      this.rgba.fill(0, (j * this.wide + left) * 4, (j * this.wide + right) * 4);
    }
  }
  // So many points of it square, from a corner that may be past its edge; nothing, where there is nothing in all of it.
  tile([x, y]: readonly [number, number], size: number): Picture | undefined {
    const out = new Uint8ClampedArray(size * size * 4), from = Math.max(0, -x), to = Math.min(size, this.wide - x);
    let any = false;
    for (let j = Math.max(0, -y); j < Math.min(size, this.tall - y); j++) {
      const at = ((y + j) * this.wide + x) * 4, row = this.rgba.subarray(at + from * 4, at + to * 4);
      out.set(row, (j * size + from) * 4);
      for (let i = 3; !any && i < row.length; i += 4) { any = row[i]! > 0; }
    }
    return any ? { wide: size, tall: size, rgba: out, box: [0, 0, 0, 0] } : undefined;
  }
  // Each point the mean of four, by how solid each of them is.
  half(): Mosaic {
    const { wide, tall, rgba } = this, [w, h] = [wide >> 1, tall >> 1], row = wide * 4;
    const out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const a = y * 2 * row + x * 8, four = [a, a + 4, a + row, a + row + 4] as const, p = (y * w + x) * 4;
        const all = rgba[four[0] + 3]! + rgba[four[1] + 3]! + rgba[four[2] + 3]! + rgba[four[3] + 3]!;
        if (!all) { continue; }
        for (let k = 0; k < 3; k++) {
          let sum = 0;
          for (const q of four) { sum += rgba[q + k]! * rgba[q + 3]!; }
          out[p + k] = sum / all;
        }
        out[p + 3] = all / 4;
      }
    }
    return new Mosaic(w, h, out);
  }
}
