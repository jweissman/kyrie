import type { Box } from './effect-types';
import { GlCard } from './gl-card';

// Boxes of the canvas told to the card all together, each of them once, and not at each of its corners (OR-14393):
// written straight into one long row of numbers, which is kept from frame to frame, since there are hundreds of them
// to a frame. Of each: its first corner's place on the canvas and in its picture, and the sixteen numbers that are the
// same for all of it; and then how much more some of them are at its other corners (GlCard.box).
export class Quads {
  private static readonly wide = GlCard.box.wide;
  private all = new Float32Array(Quads.wide * 64);
  private long = 0;
  // Where the last that was begun has its numbers.
  private at = 0;
  // How large the canvas is, asked of it once for all that is told in one go: it is slow to say so.
  private width = 1;
  private height = 1;
  constructor(private readonly card: GlCard) {}
  get none(): boolean { return !this.long; }
  // to: the box on the canvas; from: its picture's, at the same corners; told: the sixteen numbers that are the same
  // for all of it. There being hundreds of them, nothing is made here.
  add(to: Box, from: Box, told: readonly number[]): void {
    this.begins(to[0], to[1], from[0], from[1]);
    this.across(to[2] - to[0], 0, from[2] - from[0], 0);
    this.down(0, to[3] - to[1], 0, from[3] - from[1]);
    this.tells(told);
  }
  // One more: its first corner, in points of the canvas, and what is read there. After it come what is across and down
  // from there and the sixteen that are alike, in any order; and where there is any more of it, that (bends, stands).
  begins(x: number, y: number, u: number, v: number): void {
    const { wide } = Quads;
    if (!this.long) { ({ wide: this.width, tall: this.height } = this.card); }
    if (this.long + wide > this.all.length) {
      const was = this.all;
      this.all = new Float32Array(was.length * 2);
      this.all.set(was);
    }
    const { all, long: at } = this;
    // Nearly all of them are always told: these alone may not be.
    for (let i = at + 28; i < at + wide; i++) { all[i] = 0; }
    all[at] = x / this.width * 2 - 1; all[at + 1] = 1 - y / this.height * 2; all[at + 2] = u; all[at + 3] = v;
    this.at = at;
    this.long += wide;
  }
  // How much further all of that is at the next corner across, and at the next one down.
  across(x: number, y: number, u: number, v: number): void {
    const { all } = this, at = this.at + 20;
    all[at] = x / this.width * 2; all[at + 1] = -y / this.height * 2; all[at + 2] = u; all[at + 3] = v;
  }
  down(x: number, y: number, u: number, v: number): void {
    const { all } = this, at = this.at + 24;
    all[at] = x / this.width * 2; all[at + 1] = -y / this.height * 2; all[at + 2] = u; all[at + 3] = v;
  }
  // Where its last corner is past where those two bring it: a box that is no wider at one end than at the other has
  // none.
  bends(x: number, y: number): void {
    const { all, at } = this;
    all[at + 32] = x / this.width * 2; all[at + 33] = -y / this.height * 2;
  }
  // The sixteen that are alike at every corner.
  tells(told: readonly number[]): void {
    const { all } = this, at = this.at + 4;
    for (let i = 0; i < 16; i++) { all[at + i] = told[i]!; }
  }
  // The first two of the last four of those are not alike: how much more each is across, and down.
  stands(x: number, y: number, x2: number, y2: number): void {
    const { all } = this, at = this.at + 28;
    all[at] = x; all[at + 1] = y; all[at + 2] = x2; all[at + 3] = y2;
  }
  // All that were told since the last time are drawn, in their order.
  sent(): void {
    this.card.boxes(this.all.subarray(0, this.long));
    this.long = 0;
  }
}
