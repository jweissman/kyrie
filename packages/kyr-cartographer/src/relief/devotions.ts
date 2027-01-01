import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { Solid } from './solid';
import { ThingBrush, type Placed } from './thing-brush';

const stone: Colour = [150, 142, 128], pale: Colour = [188, 180, 164], linen: Colour = [206, 198, 180];
const oak: Colour = [132, 84, 50], dark: Colour = [92, 60, 40], wine: Colour = [138, 42, 48];
const brass: Colour = [168, 124, 58], soot: Colour = [44, 38, 36], wax: Colour = [214, 202, 172];
const flame: Colour = [255, 196, 112], heart: Colour = [255, 236, 190], iron: Colour = [88, 84, 82];

// What one prays before, what one kneels at, and the stone over somebody who lies under the floor.
export class Devotions extends Solid {
  private static readonly pieces = ['highaltar', 'kneeler', 'graveslab', 'candlestand', 'oillamp', 'litlamp'] as const;
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const piece = this.pieces.find(p => p === kind);
    if (!piece) { return false; }
    const of = new Devotions(it, by);
    of[piece]();
    of.finish();
    return true;
  }
  // A table of stone on a step, a cloth let down over its face, and a candlestick at either end with nothing lit in it.
  private highaltar(): void {
    const { box: [, , w, h] } = this.it, long = w * 100 - 20, deep = h * 100 - 20;
    this.block(stone, 0, 0, 0, long, deep, 9);
    this.block(stone, 0, -deep * 0.1, 9, long * 0.8, deep * 0.58, 34);
    this.block(pale, 0, -deep * 0.1, 43, long * 0.88, deep * 0.68, 7);
    this.block(linen, 0, -deep * 0.1, 50, long * 0.5, deep * 0.69, 1.5);
    this.block(linen, 0, deep * 0.25, 20, long * 0.5, 2, 31);
    for (const x of [-0.2, 0.2]) { this.block(wine, long * x, deep * 0.263, 20, 5, 1, 31); }
    for (const x of [-0.37, 0.37]) {
      this.turn(brass, long * x, -deep * 0.14, 50, 9, 53, 9, 55, 3, 66, 3, 68, 7, 70, 7, 70, 0);
      this.turn(wax, long * x, -deep * 0.14, 70, 3.4, 92, 3.4, 92, 0);
    }
  }
  // A tall iron stand, and on its dish one thick candle that is always burning.
  private candlestand(): void {
    this.turn(iron, 0, 0, 0, 20, 3, 20, 6, 5, 62, 3.5, 66, 13, 70, 15, 70, 0);
    this.turn(wax, 0, 0, 70, 7, 92, 6.5, 92, 0);
    this.burning(92, 4.5);
    this.by.light(this.it.cx, this.it.cy, 0.5, 3.6);
  }
  // A broad bowl of oil on a pillar of brass. Out, it is dark at the lip, where it burned once.
  private oillamp(): void {
    this.turn(stone, 0, 0, 0, 25, 8, 25, 8, 18, 13, 18, 13, 0);
    this.turn(brass, 0, 0, 13, 11, 17, 7, 40, 5, 44, 9, 48, 5, 74, 5, 80, 11, 88, 25, 94, 28, 94, 24, 88, 18);
    this.turn(soot, 0, 0, 89, 21, 90, 0);
  }
  private litlamp(): void {
    this.oillamp();
    this.turn([240, 168, 80], 0, 0, 90.5, 21, 91, 0);
    this.burning(91, 8);
    this.by.burns([this.it.cx, this.it.cy], [0.95, 7], { wide: 0.16, high: 0.92, steady: true });
  }
  // A flame that stands still, so high and so broad.
  private burning(z: number, r: number): void {
    this.surface.glows = true;
    this.turn(flame, 0, 0, z, r * 0.5, z + r * 0.8, r, z + r * 1.8, r * 0.72, z + r * 3.6, 0);
    this.orb(heart, 0, r * 0.8, z + r * 0.9, r * 0.5, r * 0.3, r * 0.8);
    this.surface.glows = false;
  }
  // The ends carry both the cushion and the desk. The open middle leaves room for the knees.
  private kneeler(): void {
    this.angle = (this.it.facing + 1) * Math.PI / 2;
    for (const x of [-30, 30]) {
      this.block(dark, x, 3, 0, 9, 71, 7, 2);
      this.block(oak, x, -18, 6, 8, 14, 54, 2);
      this.rod(oak, 4, [x, -17, 42], [x, -4, 60]);
      this.orb(brass, x, -10, 44, 2.5);
    }
    this.block(oak, 0, 18, 6, 67, 34, 6, 2);
    this.block(wine, 0, 18, 12, 62, 31, 8, 4);
    this.block(dark, 0, -20, 38, 56, 6, 6);
    for (const x of [-18, 0, 18]) { this.block(oak, x, -20, 43, x ? 5 : 10, 5, 17); }
    this.block(oak, 0, -19, 58, 74, 32, 6, 2);
    this.block(wine, 0, -19, 64, 57, 25, 3, 1);
    for (const x of [-21, 21]) {
      this.block(brass, x, -19, 67, 2, 24, 0.6); this.orb(brass, x, 18, 20, 1.6);
    }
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
