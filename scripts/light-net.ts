import { join } from 'node:path';
import type { Picture } from 'kyr-cartographer';
import { Pictures } from './arenas/pictures';

// The net of light that water throws on its bed, and leaves on the ground (DR-705, OR-14215): the edges between the
// cells of a voronoi, bent a little, thin where they run and wider where three meet. It joins at its sides. It is made
// as the site is built, and whoever draws it reads it twice, at two sizes going two ways, and keeps the darker.
export class LightNet {
  static readonly wide = 256;
  // How many cells it has each way, and how far each one's middle is from its place, of a cell.
  private static readonly cells = 7;
  private static readonly astray = 0.82;
  private static middles(): readonly (readonly [number, number])[] {
    const { cells, astray } = this;
    return Array.from({ length: cells * cells }, (_, i) =>
      [1, 2].map(k => 0.5 + astray * (this.drawn(i * 2 + k) - 0.5)) as [number, number]);
  }
  // A number of its own from 0 to 1, always the same.
  private static drawn(n: number): number {
    let a = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
    a = Math.imul(a ^ a >>> 13, 0xc2b2ae35);
    return ((a ^ a >>> 16) >>> 0) / 2 ** 32;
  }
  static tile(wide = this.wide): Picture {
    const rgba = new Uint8ClampedArray(wide * wide * 4), all = this.middles(), { cells } = this;
    for (let y = 0; y < wide; y++) {
      for (let x = 0; x < wide; x++) {
        const [a, b] = this.bent(x / wide, y / wide), [which, ...near] = this.near(all, a * cells, b * cells);
        const light = this.light(near, this.strong(x / wide, y / wide), this.drawn(which! + 501) ** 2);
        rgba.fill(Math.round(255 * light), (y * wide + x) * 4, (y * wide + x) * 4 + 3);
        rgba[(y * wide + x) * 4 + 3] = 255;
      }
    }
    return { wide, tall: wide, rgba, box: [0, 0, wide, wide] };
  }
  // Beside the arenas' own pictures, where their page has it from (web/effects/hall-painter.ts).
  static async put(site: string): Promise<void> {
    await Pictures.write(this.tile(), join(site, 'arenas/made/net.webp'), 90);
  }
  // No edge of it is straight: a place is read a little aside, by waves that come round within the tile.
  private static bent(x: number, y: number): readonly [number, number] {
    const { wave } = this;
    return [x + 0.016 * wave(2 * y + 0.1) + 0.009 * wave(5 * y + 3 * x) + 0.005 * wave(9 * y - 4 * x),
      y + 0.016 * wave(2 * x + 0.35) + 0.009 * wave(4 * x - 5 * y) + 0.005 * wave(8 * x + 7 * y)];
  }
  private static wave(this: void, part: number): number { return Math.sin(2 * Math.PI * part); }
  // Which middle is the nearest; and how far the three nearest are, in cells.
  private static near(all: readonly (readonly [number, number])[], x: number, y: number): readonly number[] {
    const { cells } = this, [i, j] = [Math.floor(x), Math.floor(y)];
    let a = 9, b = 9, c = 9, which = 0;
    for (let q = j - 2; q <= j + 2; q++) {
      for (let p = i - 2; p <= i + 2; p++) {
        const of = (q + cells) % cells * cells + (p + cells) % cells, [dx, dy] = all[of]!;
        const d = Math.hypot(p + dx - x, q + dy - y);
        if (d < a) { [a, b, c, which] = [d, a, b, of]; } else if (d < b) { [b, c] = [d, b]; } else if (d < c) { c = d; }
      }
    }
    return [which, a, b, c];
  }
  // How strong the net is about a place, from .35 to 1, by slow waves that come round within the tile: so that no line
  // goes on as it began.
  private static strong(x: number, y: number): number {
    const { wave } = this;
    const all = wave(x + 2 * y + 0.2) + wave(2 * x - y + 0.7) + wave(3 * x + y) + wave(x - 3 * y + 0.4);
    return 0.35 + 0.65 * (0.5 + all / 8) ** 1.4;
  }
  // Brightest and widest where three cells meet, and thin and faint between, with a little spilled about it; and a soft
  // glow within a cell, which only some have much of, and which is nothing at its edge, where the next has its own.
  private static light([a, b, c]: readonly number[], strong: number, glows: number): number {
    const edge = b! - a!, corner = Math.exp(-4.5 * (c! - a!)), { exp } = Math;
    const line = (0.2 + 0.95 * corner) * exp(-edge * (19 - 12 * corner)) * strong + 0.3 * corner * exp(-4 * edge);
    return Math.min(1, line + strong * (0.1 * exp(-2.2 * edge) + 0.16 * glows * (1 - exp(-4 * edge))));
  }
}
