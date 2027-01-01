// What is different in each stone and board, and always the same in the same one.
export class SolidChance {
  constructor(private seed: number) {}
  next(): number {
    this.seed = this.seed + 0x6d2b79f5 | 0;
    let t = Math.imul(this.seed ^ this.seed >>> 15, 1 | this.seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  }
  of(from: number, to: number): number { return from + (to - from) * this.next(); }
  private static at(x: number, y: number, z: number): number {
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483629);
    n = Math.imul(n ^ n >>> 13, 1274126177);
    return ((n ^ n >>> 16) >>> 0) / 2 ** 32;
  }
  private static soft(t: number): number { return t * t * (3 - 2 * t); }
  // A number from -1 to 1 that goes slowly from place to place.
  static noise(this: void, x: number, y: number, z: number): number {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const [u, v, w] = [SolidChance.soft(x - i), SolidChance.soft(y - j), SolidChance.soft(z - k)];
    let out = 0;
    for (let c = 0; c < 8; c++) {
      const [a, b, d] = [c & 1, c >> 1 & 1, c >> 2];
      out += SolidChance.at(i + a, j + b, k + d) * (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w);
    }
    return out * 2 - 1;
  }
}
