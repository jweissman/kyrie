import { Coarse } from './coarse';
import type { Field } from './field';
import { Grain } from './grain';
import type { Wet } from './marks';
import type { Sheet } from './sheet';

// Water on a floor, its edge uneven and its middle dark; ice, pale and cracked; and what runs in the earth, which is
// its own light.
export class Waters {
  private static readonly fine = 4;
  private readonly wave: Float32Array;
  private readonly ragged: Float32Array;
  private readonly broad: Float32Array;
  private constructor(private readonly sheet: Sheet, private readonly rgb: Float32Array) {
    this.wave = sheet.row(); this.ragged = sheet.row(); this.broad = sheet.row();
  }
  // low: how much of it there is, four points to a square.
  static of(sheet: Sheet, rgb: Float32Array, kind: Wet, low: Field): void {
    const { unit, wide, tall, open } = sheet, q = Waters.fine, waters = new Waters(sheet, rgb);
    // The rows of it there is water within a square of.
    const wet = new Uint8Array(low.tall);
    for (let s = 0; s < low.at.length; s++) {
      const j = Math.floor(s / low.wide);
      if (low.at[s]) { wet.fill(1, Math.max(0, j - q), j + q + 1); s = (j + 1) * low.wide - 1; }
    }
    const edge = new Coarse(low.blurred(q * 0.45), unit / q, wide),
      depth = new Coarse(low.blurred(q * 0.9), unit / q, wide);
    const [wave, ragged, broad] = [Grain.of(unit / 2, 7), Grain.of(unit, 8), Grain.of(unit * 0.8, 12)];
    for (let y = 0; y < tall; y++) {
      if (!wet[Math.floor(y / unit * q)]) { continue; }
      const at = edge.read(y), deep = depth.read(y);
      sheet.grain(wave, y, waters.wave); sheet.grain(ragged, y, waters.ragged); sheet.grain(broad, y, waters.broad);
      for (let x = 0, s = y * wide; x < wide; x++, s++) {
        if (at[x]! < 0.2 || !open.at[s]) { continue; }
        const much = Math.min(1, Math.max(0, (at[x]! - 0.5 + (waters.ragged[x]! - 0.5) * 0.25) * 6 + 0.5));
        waters[kind](s * 3, x, much, Math.min(1, Math.max(0, deep[x]! * 1.6 - 0.5)));
      }
    }
  }
  private water(p: number, x: number, much: number, d: number): void {
    const ripple = Math.abs(this.wave[x]! - 0.5) < 0.03 ? 1.25 : 1, rim = Math.max(0, 1 - Math.abs(much - 0.5) * 2.4);
    this.put(p, much, [(66 - 44 * d) * ripple, (96 - 50 * d) * ripple, (96 - 42 * d) * ripple],
      [rim * 34, rim * 42, rim * 38]);
  }
  // Red where it has a crust, and white-hot where that is cracked.
  private lava(p: number, x: number, much: number): void {
    const hot = Math.max(0, 1 - Math.abs(this.broad[x]! * 0.65 + this.wave[x]! * 0.35 - 0.5) / 0.14) ** 1.3;
    this.put(p, much, [128 + 82 * hot, 26 + 118 * hot, 8 + 36 * hot], [0, 0, 0]);
  }
  private ice(p: number, x: number, much: number): void {
    const crack = Math.abs(this.ragged[x]! - 0.5) < 0.014 ? 1.3 : 1, tone = (0.86 + 0.24 * this.broad[x]!) * crack;
    const rim = Math.max(0, 1 - Math.abs(much - 0.5) * 2.4) * 30;
    this.put(p, much, [146 * tone, 182 * tone, 202 * tone], [rim, rim, rim]);
  }
  private put(p: number, much: number, [r, g, b]: readonly [number, number, number],
    [i, j, k]: readonly [number, number, number]): void {
    const { rgb } = this;
    rgb[p] = rgb[p]! * (1 - much) + r * much + i;
    rgb[p + 1] = rgb[p + 1]! * (1 - much) + g * much + j;
    rgb[p + 2] = rgb[p + 2]! * (1 - much) + b * much + k;
  }
}
