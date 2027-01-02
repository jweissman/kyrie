import type { Box } from './effect-types';

// What is drawn in one go of the card's: all of one kind, in their order.
export interface Batch { kind: string; all: unknown[] }
// Its boxes on the canvas, four numbers to each, and the one about all of them.
interface Open extends Batch { boxes: number[]; l: number; t: number; r: number; b: number }

// Whatever is told one after another, the furthest first, in as few goes of one kind each as look the same as if each
// were drawn by itself (OR-14393): it joins the last go of its own kind, unless it would be drawn over something that
// was told since. It is the number of times that the card is spoken to that costs, and not how much it is told.
export class Batches {
  private readonly open: Open[] = [];
  get all(): readonly Batch[] { return this.open; }
  add(kind: string, one: unknown, at: Box): void {
    const { open } = this, l = at[0], t = at[1], r = at[2], b = at[3];
    let i = open.length - 1;
    while (i >= 0 && open[i]!.kind !== kind) { i = Batches.meets(open[i]!, at) ? -1 : i - 1; }
    if (i < 0) { open.push({ kind, all: [one], boxes: [l, t, r, b], l, t, r, b }); return; }
    const to = open[i]!;
    to.all.push(one);
    to.boxes.push(l, t, r, b);
    if (l < to.l) { to.l = l; }
    if (t < to.t) { to.t = t; }
    if (r > to.r) { to.r = r; }
    if (b > to.b) { to.b = b; }
  }
  private static meets(of: Open, at: Box): boolean {
    const l = at[0], t = at[1], r = at[2], b = at[3];
    if (l >= of.r || r <= of.l || t >= of.b || b <= of.t) { return false; }
    const { boxes } = of;
    for (let i = 0; i < boxes.length; i += 4) {
      if (l < boxes[i + 2]! && r > boxes[i]! && t < boxes[i + 3]! && b > boxes[i + 1]!) { return true; }
    }
    return false;
  }
}
