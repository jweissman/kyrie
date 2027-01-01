import type { Box, Point } from './effect-types';
import { GlCard } from './gl-card';

// Boxes of the canvas told to the card all together: written straight into one long row of numbers, which is kept from
// frame to frame, since there are hundreds of them to a frame.
export class Quads {
  // Twenty numbers to a corner, and six corners to a box.
  private static readonly wide = 20;
  private static readonly most = Quads.wide * 6;
  private all = new Float32Array(Quads.most * 64);
  private long = 0;
  constructor(private readonly card: GlCard) {}
  get none(): boolean { return !this.long; }
  // to: the box on the canvas; from: its picture's, at the same corners; told: the sixteen numbers that are the same
  // for all of it. There being hundreds of them, nothing is made here.
  add(to: Box, from: Box, told: readonly number[]): void {
    this.room();
    const { all, card: { canvas: { width, height } } } = this, x = to[0] / width * 2 - 1, x2 = to[2] / width * 2 - 1;
    const y = 1 - to[1] / height * 2, y2 = 1 - to[3] / height * 2, u = from[0], v = from[1], u2 = from[2], v2 = from[3];
    for (const corner of GlCard.six) {
      const at = this.long, a = corner[0], b = corner[1];
      all[at] = a ? x2 : x; all[at + 1] = b ? y2 : y; all[at + 2] = a ? u2 : u; all[at + 3] = b ? v2 : v;
      for (let i = 0; i < 16; i++) { all[at + 4 + i] = told[i]!; }
      this.long += Quads.wide;
    }
  }
  // The same where the numbers after its place on the canvas, eighteen of them, are not alike at its corners.
  box([l, t, r, b]: Box, told: (a: number, b: number) => readonly number[]): void {
    for (const [a, c] of GlCard.six) { this.corner([l + a * (r - l), t + c * (b - t)], told(a, c)); }
  }
  // One corner by itself: a place on the canvas, in points, and the numbers after it. Three make a face.
  corner([x, y]: Point, told: readonly number[]): void {
    this.room();
    const { width, height } = this.card.canvas, { all, long } = this;
    all[long] = x / width * 2 - 1; all[long + 1] = 1 - y / height * 2;
    for (let i = 0; i < Quads.wide - 2; i++) { all[long + 2 + i] = told[i]!; }
    this.long += Quads.wide;
  }
  private room(): void {
    if (this.long + Quads.most <= this.all.length) { return; }
    const was = this.all;
    this.all = new Float32Array(was.length * 2);
    this.all.set(was);
  }
  // All that were told since the last time are drawn, in their order.
  sent(): void {
    this.card.draw(this.all.subarray(0, this.long));
    this.long = 0;
  }
}
