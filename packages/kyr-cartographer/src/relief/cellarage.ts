import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { Solid } from './solid';
import { ThingBrush, type Placed } from './thing-brush';

const gap: Colour = [20, 16, 15], earth: Colour = [66, 54, 46], chip: Colour = [164, 154, 136];
const meal: Colour = [206, 186, 142], sack: Colour = [176, 140, 94], dark: Colour = [104, 76, 50];
const iron: Colour = [70, 70, 72], rim: Colour = [122, 118, 112], wet: Colour = [34, 42, 46];

// What rats leave of a store, and how they come to it: the hole that they have made at the foot of a wall, a sack that
// is gnawed through, and a drain with its grating off.
export class Cellarage extends Solid {
  private static readonly pieces = ['rathole', 'spilt', 'drain'] as const;
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const piece = this.pieces.find(p => p === kind);
    if (!piece) { return false; }
    const of = new Cellarage(it, by);
    of[piece]();
    of.finish();
    return true;
  }
  // In the wall behind it, as high as a cat; what was dug out of it lies before it.
  private rathole(): void {
    for (const [x, w, h] of [[0, 60, 24], [-2, 50, 34], [1, 34, 42], [0, 18, 46]] as const) {
      this.block(gap, x, -49, 0, w, 2, h);
    }
    for (const [x, y, r, c] of [[-35, -40, 8, chip], [34, -42, 6, chip], [-19, -30, 5, earth], [31, -31, 5, earth],
      [14, -27, 4, chip], [-34, -27, 4, chip], [4, -18, 3, earth]] as const) {
      this.orb(c, x, y, r * 0.5, r, r * 0.8, r * 0.7);
    }
    const { by: { lies }, it: { cx, cy } } = this;
    lies.round(cx, cy - 0.34, 0.3, { colour: earth });
  }
  // A sack on its side, its seam open, and the meal run out of it and trodden about.
  private spilt(): void {
    const { by: { lies }, it: { cx, cy } } = this;
    for (const [x, y, r] of [[0.08, 0.02, 0.36], [0.42, 0.1, 0.3], [0.68, -0.02, 0.2], [0.3, -0.22, 0.2],
      [0.86, 0.16, 0.08], [0.62, 0.34, 0.07], [0.1, 0.4, 0.09]] as const) {
      lies.round(cx + x, cy + y, r, { colour: ThingBrush.of3(meal, 0.9) });
    }
    this.orb(sack, -48, 0, 15, 36, 22, 16); this.orb(sack, -24, 2, 12, 20, 18, 13);
    for (const x of [-56, -47]) {
      for (let i = -3; i < 4; i++) {
        const a = i * 0.38, b = a + 0.38;
        this.rod(dark, 1.8, [x, 22 * Math.sin(a), 15 + 16 * Math.cos(a)],
          [x, 22 * Math.sin(b), 15 + 16 * Math.cos(b)]);
      }
    }
    this.rod(dark, 1.8, [-71, 0, 27], [-19, 0, 26]);
    this.orb(dark, -10, 4, 9, 6, 11, 8);
    for (let i = 0; i < 28; i++) {
      const a = i * 2.4, d = 0.23 + i * 0.017;
      lies.round(cx + 0.35 + d * Math.cos(a), cy + d * Math.sin(a) * 0.62, 0.024,
        { colour: i % 3 ? [245, 220, 168] : [156, 119, 73] });
    }
    this.orb(meal, 8, 5, 2, 22, 16, 8); this.orb(meal, 34, 9, 1, 15, 12, 5);
  }
  // A square shaft in the floor with a rim of stone, and its bars thrown down beside it.
  private drain(): void {
    const { by: { lies }, it: { box: [x, y, w, h] } } = this, r = x + w - 0.1, l = r - 0.9;
    for (const [i, colour] of [[0.02, rim], [0.14, wet], [0.2, gap]] as const) {
      lies.shape([[l + i, y + i], [r - i, y + i], [r - i, y + h - i], [l + i, y + h - i]], { colour });
    }
    // In a narrow yard the grate is still over the shaft, a little askew.
    const centre = w < 2 ? -6 : -50;
    this.angle = w < 2 ? 0.19 : 0.34;
    for (const a of [-24, -12, 0, 12, 24]) { this.rod(iron, 2.4, [centre + a, -32, 4], [centre + a, 32, 4]); }
    for (const b of [-32, 32]) { this.rod(iron, 3, [centre - 26, b, 4], [centre + 26, b, 4]); }
    this.angle = 0;
  }
}
