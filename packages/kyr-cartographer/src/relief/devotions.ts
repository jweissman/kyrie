import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { Solid } from './solid';
import { ThingBrush, type Placed } from './thing-brush';

const stone: Colour = [150, 142, 128], pale: Colour = [188, 180, 164], linen: Colour = [206, 198, 180];
const oak: Colour = [132, 84, 50], dark: Colour = [92, 60, 40], wine: Colour = [138, 42, 48];
const brass: Colour = [168, 124, 58], soot: Colour = [44, 38, 36];

// What one prays before, what one kneels at, and the stone over somebody who lies under the floor.
export class Devotions extends Solid {
  private static readonly pieces = ['highaltar', 'kneeler', 'graveslab'] as const;
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const piece = this.pieces.find(p => p === kind);
    if (!piece) { return false; }
    const of = new Devotions(it, by);
    of[piece]();
    of.finish();
    return true;
  }
  // A table of stone on a step, a cloth let down over its face, and on it a lamp with a broad bowl that has gone out.
  private highaltar(): void {
    const { box: [, , w, h] } = this.it, long = w * 100 - 20, deep = h * 100 - 20;
    this.block(stone, 0, 0, 0, long, deep, 9);
    this.block(stone, 0, -deep * 0.1, 9, long * 0.8, deep * 0.58, 34);
    this.block(pale, 0, -deep * 0.1, 43, long * 0.88, deep * 0.68, 7);
    this.block(linen, 0, -deep * 0.1, 50, long * 0.5, deep * 0.69, 1.5);
    this.block(linen, 0, deep * 0.25, 20, long * 0.5, 2, 31);
    for (const x of [-0.2, 0.2]) { this.block(wine, long * x, deep * 0.263, 20, 5, 1, 31); }
    this.turn(brass, 0, -deep * 0.1, 51, 15, 54, 15, 56, 5, 67, 4, 70, 8, 76, 19, 80, 21, 80, 18, 74, 12);
    this.turn(soot, 0, -deep * 0.1, 76, 15, 77, 0);
  }
  // A low board to kneel on, and before it a sloping desk to lean on.
  private kneeler(): void {
    this.angle = (this.it.facing + 1) * Math.PI / 2;
    this.block(oak, 0, 18, 0, 66, 34, 12); this.block(wine, 0, 18, 12, 58, 28, 5);
    for (const x of [-30, 30]) { this.block(dark, x, -20, 0, 6, 20, 62); }
    this.block(oak, 0, -24, 8, 56, 5, 50);
    this.block(oak, 0, -20, 62, 70, 27, 5); this.block(wine, 0, -20, 67, 54, 20, 2);
  }
  // Level with the floor, so that one walks over it: a border, the sun, and the lines of a name cut in it.
  private graveslab(): void {
    const { by: { lies }, it: { box: [x, y, w, h], face } } = this;
    const cut = { colour: ThingBrush.of3(face, 0.42), dark: 0.8 };
    lies.shape([[x + 0.05, y + 0.05], [x + w - 0.05, y + 0.05], [x + w - 0.05, y + h - 0.05], [x + 0.05, y + h - 0.05]],
      { colour: ThingBrush.of3(face, 1.06) });
    const [l, t, r, b] = [x + 0.16, y + 0.16, x + w - 0.16, y + h - 0.16], cx = x + w / 2, top = y + h * 0.13;
    lies.line([[l, t], [r, t], [r, b], [l, b], [l, t]], 0.035, cut);
    // The sun that is over the altar.
    const [cy, far] = [top + h * 0.17, w * 0.13];
    lies.round(cx, cy, far, cut);
    for (let i = 0; i < 8; i++) {
      const [u, v] = [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)], out = far * (i % 2 ? 1.9 : 2.4);
      lies.line([[cx + u * far * 1.35, cy + v * far * 1.35], [cx + u * out, cy + v * out]], 0.05, cut);
    }
    for (const [i, long] of [0.3, 0.22, 0.27, 0.14].entries()) {
      // So many letters, each a stroke, with a gap between words.
      const at = y + h * (0.56 + i * 0.09), n = Math.floor(long * w / 0.045);
      for (let k = 0; k < n; k++) {
        if ((k * 7 + i * 3) % 6 === 5) { continue; }
        const a = cx + (k - n / 2 + 0.5) * 0.09;
        lies.line([[a, at], [a + 0.03 * ((k + i) % 3 - 1), at + 0.09]], 0.03, cut);
      }
    }
  }
}
