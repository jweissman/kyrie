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
  private readonly found: number[] = [];
  constructor(readonly wide: number, readonly tall: number, private readonly from: Laid) {
    this.at = new Float32Array(wide + 2);
  }
  x(x: number): number { return (x - this.from.left) * this.from.unit; }
  y(y: number): number { return (y - this.from.top) * this.from.unit; }
  shape(points: readonly Point[], put: (y: number, low: number, most: number) => void): void {
    const line = points.map(([x, y]) => [this.x(x), this.y(y)] as const);
    let [top, foot] = [Infinity, -Infinity];
    for (const [, y] of line) { top = Math.min(top, y); foot = Math.max(foot, y); }
    this.lay([top, foot], Scan.row.bind(Scan, line), put);
  }
  // put: a row, and the first and the last point of it that is gone over.
  lay([top, foot]: readonly [number, number], spans: Spans, put: (y: number, low: number, most: number) => void): void {
    const { at, found, wide, tall } = this;
    for (let y = Math.max(0, Math.floor(top)); y < Math.min(tall, Math.ceil(foot)); y++) {
      let [low, most] = [wide, -1];
      for (let sub = 0; sub < 4; sub++) {
        found.length = 0;
        spans(y + sub / 4 + 0.125, found);
        for (let i = 0; i + 1 < found.length; i += 2) {
          const a = Math.max(0, found[i]!), b = Math.min(wide, found[i + 1]!);
          if (b <= a) { continue; }
          const first = Math.floor(a), last = Math.min(wide - 1, Math.floor(b));
          low = Math.min(low, first); most = Math.max(most, last);
          if (first === last) { at[first]! += (b - a) / 4; continue; }
          at[first]! += (first + 1 - a) / 4; at[last]! += (b - last) / 4;
          for (let x = first + 1; x < last; x++) { at[x]! += 0.25; }
        }
      }
      if (most >= low) { put(y, low, most); }
    }
  }
}
