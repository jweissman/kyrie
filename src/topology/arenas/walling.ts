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
    const [ax, ay] = this.line.at(-1)!, long = Math.hypot(x - ax, y - ay), [ux, uy] = [(x - ax) / long, (y - ay) / long];
    // Out of the building is on the left hand.
    const at = (along: number, out: number): Point => [Walling.near(ax + ux * along + uy * out), Walling.near(ay + uy * along - ux * out)];
    for (const { at: mid, wide, deep, how = 'square' } of [...recesses].sort((p, q) => p.at - q.at)) {
      const half = wide / 2, from = mid - half;
      this.line.push(at(from, 0));
      if (how === 'round') {
        for (let i = 1; i < 16; i++) {
          const t = i * Math.PI / 16;
          this.line.push(at(mid - half * Math.cos(t), deep * Math.sin(t)));
        }
      } else {
        const less = how === 'canted' ? Math.min(half * 0.5, deep) : 0;
        if (less) { this.line.push(at(from, deep - less)); }
        this.line.push(at(from + less, deep), at(mid + half - less, deep));
        if (less) { this.line.push(at(mid + half, deep - less)); }
      }
      this.line.push(at(mid + half, 0));
    }
    this.line.push(Walling.whole([x, y]));
    return this;
  }
  // Round to where it began.
  shut(...recesses: readonly Recess[]): Point[] {
    this.to(...this.line[0]!, ...recesses);
    return this.line.slice(0, -1);
  }
  private static near(n: number): number { return Math.round(n * 100) / 100; }
  private static whole([x, y]: Point): Point { return [this.near(x), this.near(y)]; }
}
