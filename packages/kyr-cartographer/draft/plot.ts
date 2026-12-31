import type { Box } from '../src/index';

// The ground a place is stood up on, a square at a time: which room or way has each square of it, counted from 1.
export class Plot {
  static readonly across = 220;
  readonly on = new Int16Array(Plot.across * Plot.across);
  at(x: number, y: number): number {
    return x < 0 || y < 0 || x >= Plot.across || y >= Plot.across ? -1 : this.on[y * Plot.across + x]!;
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
}
