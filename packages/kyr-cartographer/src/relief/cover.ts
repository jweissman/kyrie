import type { Point } from '../plan-types';
import { Scan } from '../scan';

export type Spans = (y: number, out: number[]) => void;
// Where a picture is of a plan: how many points a square is across, and the square the picture begins at.
export interface Laid { unit: number; left: number; top: number }

// How much of each point a shape goes over, row by row, so that its edge is smooth: four lines are looked along in
// every row of points. Shapes are told in squares of the plan.
export class Cover {
  // How much of each point of the row in hand; whoever is given a row leaves nothing in it.
  readonly at: Float32Array;
  // Where each of the four lines goes into the shape and out of it; and how far along the row any of them has been.
  private readonly found: readonly number[][] = [[], [], [], []];
  private low = 0;
  private most = 0;
  constructor(readonly wide: number, readonly tall: number, private readonly from: Laid) {
    this.at = new Float32Array(wide + 2);
  }
  x(x: number): number { return (x - this.from.left) * this.from.unit; }
  y(y: number): number { return (y - this.from.top) * this.from.unit; }
  shape(points: readonly Point[], put: (y: number, low: number, most: number) => void): void {
    const line = points.map(([x, y]) => [this.x(x), this.y(y)] as const);
    let [top, foot, left, right] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, y] of line) {
      top = Math.min(top, y); foot = Math.max(foot, y); left = Math.min(left, x); right = Math.max(right, x);
    }
    // Most of what a floor has lies to one side of a part of it.
    if (right <= 0 || left >= this.wide) { return; }
    this.lay([top, foot], Scan.row.bind(Scan, line), put);
  }
  // put: a row, and the first and the last point of it that is gone over.
  lay([top, foot]: readonly [number, number], spans: Spans, put: (y: number, low: number, most: number) => void): void {
    const { found, tall } = this;
    for (let y = Math.max(0, Math.floor(top)), end = Math.min(tall, Math.ceil(foot)); y < end; y++) {
      for (const [sub, out] of found.entries()) { out.length = 0; spans(y + sub / 4 + 0.125, out); }
      const [from, to] = this.solid();
      this.low = this.wide; this.most = -1;
      for (const out of found) {
        for (let i = 0; i + 1 < out.length; i += 2) { this.span(out[i]!, out[i + 1]!, from, to); }
      }
      if (to > from) { this.at.fill(1, from, to); }
      if (this.most >= this.low) { put(y, this.low, this.most); }
    }
  }
  // The points of a row that all four lines go over whole, where each of them goes over one stretch: most of a shape.
  private solid(): readonly [from: number, to: number] {
    let [from, to] = [0, this.wide - 1];
    for (const out of this.found) {
      if (out.length !== 2) { return [0, 0]; }
      from = Math.max(from, Math.floor(out[0]!) + 1); to = Math.min(to, Math.floor(out[1]!));
    }
    return to > from ? [from, to] : [0, 0];
  }
  // One line's stretch, but for those points, which are done at once.
  private span(left: number, right: number, from: number, to: number): void {
    const { at, wide } = this, a = Math.max(0, left), b = Math.min(wide, right);
    if (b <= a) { return; }
    const first = Math.floor(a), last = Math.min(wide - 1, Math.floor(b));
    this.low = Math.min(this.low, first); this.most = Math.max(this.most, last);
    if (first === last) { at[first]! += (b - a) / 4; return; }
    at[first]! += (first + 1 - a) / 4; at[last]! += (b - last) / 4;
    for (let x = first + 1; x < last; x++) { if (x === from) { x = to - 1; } else { at[x]! += 0.25; } }
  }
}
