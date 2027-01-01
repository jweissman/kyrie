import type { Box } from './effect-types';
import { GlCard } from './gl-card';

// Boxes of the canvas told to the card all together: written straight into one long row of numbers, which is kept from
// frame to frame, since there are hundreds of them to a frame.
export class Quads {
  // Twenty numbers to a corner, and six corners to a box.
  private static readonly corner = 20;
  private static readonly most = Quads.corner * 6;
  private all = new Float32Array(Quads.most * 64);
  private long = 0;
  constructor(private readonly card: GlCard) {}
  get none(): boolean { return !this.long; }
  // to: the box on the canvas; from: its picture's, at the same corners; told: the sixteen numbers that are the same
  // for all of it.
  add([l, t, r, b]: Box, [u, v, u2, v2]: Box, told: readonly number[]): void {
    this.room();
    const { width, height } = this.card.canvas, [x, x2] = [l / width * 2 - 1, r / width * 2 - 1];
    const [y, y2] = [1 - t / height * 2, 1 - b / height * 2];
    const { all } = this;
    for (const [a, b] of GlCard.six) {
      const at = this.long;
      all[at] = a ? x2 : x; all[at + 1] = b ? y2 : y; all[at + 2] = a ? u2 : u; all[at + 3] = b ? v2 : v;
      for (let i = 0; i < 16; i++) { all[at + 4 + i] = told[i]!; }
      this.long += Quads.corner;
    }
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
