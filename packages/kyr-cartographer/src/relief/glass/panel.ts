import { Field } from '../field';
import { Bay } from './bay';
import type { Drawn, Rgb } from './drawn';

// The light that comes through a window, at every point of it: seen from within it, and where it has gone so far that
// its cuts have run together. In squares from the middle of its sill.
export class Panel {
  // How much is kept about it, for its light to go out over.
  private static readonly about = 0.9;
  readonly wide: number;
  readonly tall: number;
  // How much of a point is glass.
  readonly glass: Field;
  private readonly rgb: readonly Field[];
  // Red, green and blue one after another, at each step.
  private readonly soft: readonly Float32Array[];
  private readonly half: number;
  // half, high: how far the wall goes that it is in. unit: how many points to a square. reach: how soft it is at each
  // step, in squares.
  constructor(private readonly of: readonly Drawn[], [half, high]: readonly [number, number],
    private readonly unit: number, reach: readonly number[]) {
    this.half = half + Panel.about;
    this.wide = Math.ceil(2 * this.half * unit); this.tall = Math.ceil((high + 2 * Panel.about) * unit);
    this.glass = new Field(this.wide, this.tall);
    this.rgb = [0, 1, 2].map(() => new Field(this.wide, this.tall));
    for (const drawn of of) { this.glaze(drawn); }
    this.soft = reach.map(r => this.blurred(Math.max(1, r * unit)));
  }
  private blurred(reach: number): Float32Array {
    const out = new Float32Array(this.wide * this.tall * 3);
    for (const [k, field] of this.rgb.entries()) {
      const { at } = field.blurred(reach, 2);
      for (let s = 0, o = k; s < at.length; s++, o += 3) { out[o] = at[s]!; }
    }
    return out;
  }
  // Each point the mean of those of the drawing that come to it.
  private glaze({ of: { at, sill, wide }, wide: n, rows, rgb, glass }: Drawn): void {
    const { unit, half, wide: across } = this, by = wide * unit / n, count = new Uint16Array(across * this.tall);
    const left = (at - wide / 2 + half) * unit, foot = (sill + Panel.about) * unit, [r, g, b] = this.rgb;
    for (let j = 0, s = 0; j < rows; j++) {
      const row = Math.floor(foot + (j + 0.5) * by) * across;
      for (let i = 0; i < n; i++, s++) {
        const o = row + Math.floor(left + (i + 0.5) * by);
        count[o]!++;
        if (!glass[s]) { continue; }
        this.glass.at[o]!++; r!.at[o]! += rgb[s * 3]!; g!.at[o]! += rgb[s * 3 + 1]!; b!.at[o]! += rgb[s * 3 + 2]!;
      }
    }
    for (const { at: field } of [this.glass, ...this.rgb]) {
      for (let o = 0; o < count.length; o++) { if (count[o]! > 1) { field[o]! /= count[o]!; } }
    }
  }
  // The light at a point, added to out; step: how soft, and less than nothing where it is as it is seen in the glass.
  read([a, z]: readonly [number, number], step: number, out: Rgb, much = 1): void {
    const { unit, wide, tall, half } = this, x = (a + half) * unit - 0.5, y = (z + Panel.about) * unit - 0.5;
    if (x < 0 || y < 0 || x >= wide - 1 || y >= tall - 1) { return; }
    if (step < 0) {
      const s = Math.round(y) * wide + Math.round(x);
      for (let k = 0; k < 3; k++) { out[k]! += this.rgb[k]!.at[s]! * much; }
      return;
    }
    const last = this.soft.length - 1, n = Math.min(last, Math.floor(step)), t = n === last ? 0 : step - n;
    this.soften([x, y], n, out, much * (1 - t));
    if (t) { this.soften([x, y], n + 1, out, much * t); }
  }
  private soften([x, y]: readonly [number, number], n: number, out: Rgb, much: number): void {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, row = this.wide * 3, at = this.soft[n]!;
    const a = much * (1 - u) * (1 - v), b = much * u * (1 - v), c = much * (1 - u) * v, d = much * u * v;
    for (let k = 0, s = j * row + i * 3; k < 3; k++, s++) {
      out[k]! += at[s]! * a + at[s + 3]! * b + at[s + row]! * c + at[s + row + 3]! * d;
    }
  }
  // How far within its glass a point is, in squares, and less than nothing without.
  near(a: number, z: number): number {
    return this.of.reduce((most, { of }) => Math.max(most, Bay.within(of, a, z)), -9);
  }
  // How much of a point of the wall is glass.
  clear(a: number, z: number): number {
    const x = Math.round((a + this.half) * this.unit - 0.5), y = Math.round((z + Panel.about) * this.unit - 0.5);
    return x < 0 || y < 0 || x >= this.wide || y >= this.tall ? 0 : this.glass.at[y * this.wide + x]!;
  }
}
