import type { Point } from 'kyr-cartographer';

// What a stretch of wall has built out from it: how far along it the middle of that is, how wide and how deep; square,
// or with a round end, or narrower at its end than at its mouth.
export interface Recess { at: number; wide: number; deep: number; how?: 'square' | 'round' | 'canted' }

// The line of a building's outer wall, gone round with the building on the right hand: from corner to corner, and what
// is built out of each stretch.
export class Walling {
  private readonly line: Point[];
  constructor(...from: Point) { this.line = [from]; }
  // On to a corner, by what is built out of the wall on the way: told from the corner it left.
  to(x: number, y: number, ...recesses: readonly Recess[]): this {
    const from = this.line.at(-1)!, long = Math.hypot(x - from[0], y - from[1]);
    const way: Point = [(x - from[0]) / long, (y - from[1]) / long];
    for (const recess of [...recesses].sort((p, q) => p.at - q.at)) {
      for (const on of Walling.edge(recess)) { this.line.push(Walling.at(from, way, on)); }
    }
    this.line.push(Walling.whole([x, y]));
    return this;
  }
  // So far along a wall and so far out of it: out of the building is on the left hand.
  private static at([x, y]: Point, [u, v]: Point, [along, out]: Point): Point {
    return this.whole([x + u * along + v * out, y + v * along - u * out]);
  }
  // The line of what is built out, each point of it so far along the wall and so far out.
  private static edge({ at: mid, wide, deep, how = 'square' }: Recess): Point[] {
    const half = wide / 2, [from, to] = [mid - half, mid + half];
    if (how === 'round') {
      const round = Array.from({ length: 15 }, (_, i): Point =>
        [mid - half * Math.cos((i + 1) * Math.PI / 16), deep * Math.sin((i + 1) * Math.PI / 16)]);
      return [[from, 0], ...round, [to, 0]];
    }
    const less = how === 'canted' ? Math.min(half * 0.5, deep) : 0;
    return [[from, 0], ...less ? [[from, deep - less] as const] : [], [from + less, deep], [to - less, deep],
      ...less ? [[to, deep - less] as const] : [], [to, 0]];
  }
  // Round to where it began.
  shut(...recesses: readonly Recess[]): Point[] {
    this.to(...this.line[0]!, ...recesses);
    return this.line.slice(0, -1);
  }
  private static near(n: number): number { return Math.round(n * 100) / 100; }
  private static whole([x, y]: Point): Point { return [this.near(x), this.near(y)]; }
}
