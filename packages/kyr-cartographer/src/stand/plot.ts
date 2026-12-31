import type { Box, Point, Side } from '../plan-types';

// The ground a place is stood up on, a square at a time: which room has each square of it, counted from 1; what a way
// goes over; and what is kept open.
export class Plot {
  static readonly across = 220;
  static readonly way = -1;
  static readonly yard = -2;
  readonly on = new Int16Array(Plot.across * Plot.across);
  at(x: number, y: number): number {
    return x < 0 || y < 0 || x >= Plot.across || y >= Plot.across ? Plot.way : this.on[y * Plot.across + x]!;
  }
  // Whether nothing has any square of a box, or any within so many squares of it, but what it may lie by.
  free([x, y, w, h]: Box, gap = 1, but = 0): boolean {
    if (x - gap < 0 || y - gap < 0 || x + w + gap > Plot.across || y + h + gap > Plot.across) { return false; }
    for (let j = y - gap; j < y + h + gap; j++) {
      for (let s = j * Plot.across + x - gap, end = s + w + 2 * gap; s < end; s++) {
        const has = this.on[s]!;
        if (has && has !== but) { return false; }
      }
    }
    return true;
  }
  lay([x, y, w, h]: Box, as: number): void {
    for (let j = y; j < y + h; j++) { this.on.fill(as, j * Plot.across + x, j * Plot.across + x + w); }
  }
  // The strip beside a box on a side, so deep, and so far off it.
  static strip([x, y, w, h]: Box, side: Side, deep: number, off = 0): Box {
    return side === 0 ? [x + w + off, y, deep, h] : side === 1 ? [x, y + h + off, w, deep]
      : side === 2 ? [x - off - deep, y, deep, h] : [x, y - off - deep, w, deep];
  }
  // A box gone out so far on a side.
  static wider([x, y, w, h]: Box, side: Side, by: number): Box {
    return side === 0 ? [x, y, w + by, h] : side === 1 ? [x, y, w, h + by]
      : side === 2 ? [x - by, y, w + by, h] : [x, y - by, w, h + by];
  }
  // How many squares there are between two boxes, the way they are farther apart.
  static apart([x, y, w, h]: Box, [u, v, p, q]: Box): number {
    return Math.max(u - x - w, x - u - p, v - y - h, y - v - q);
  }
  static middle([x, y, w, h]: Box): Point { return [x + w / 2, y + h / 2]; }
}
