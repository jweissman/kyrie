// The picture of noise that solids are uneven by, in three ways: it joins at its sides, and is soft far off.
export class SolidGrain {
  static readonly wide = 64;
  private static readonly each = 32;
  private static at(x: number, y: number, z: number): number {
    const { each } = this;
    return x % each + each * (y % each + each * (z % each));
  }
  static made(): Uint8Array {
    const { wide, each } = this, drawn = new Uint8Array(each ** 3), out = new Uint8Array(wide ** 3);
    for (let i = 0, n = 1234567; i < drawn.length; i++) {
      n = Math.imul(n ^ n >>> 15, 2246822519) + 0x6d2b79f5 | 0;
      drawn[i] = (n ^ n >>> 13) & 255;
    }
    // Every second point is one that is drawn, and those between are halfway from each to the next.
    for (let c = 0; c < out.length; c++) {
      const [x, y, z] = [c % wide, Math.floor(c / wide) % wide, Math.floor(c / wide / wide)];
      const [i, j, k] = [x >> 1, y >> 1, z >> 1], [a, b, d] = [x & 1, y & 1, z & 1];
      let sum = 0;
      for (let n = 0; n < 8; n++) { sum += drawn[this.at(i + (n & 1) * a, j + (n >> 1 & 1) * b, k + (n >> 2) * d)]!; }
      out[c] = sum / 8;
    }
    return out;
  }
}
