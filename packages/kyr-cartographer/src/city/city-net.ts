import type { Point } from '../plan-types';
import { CityCells, type Cell } from './city-cells';

// A stretch between two corners of the cells, which a street may go along: the cells on either side of it, or the
// river, or the end of the land.
export interface Stretch { id: string; ends: readonly [string, string]; between: readonly [number, number];
  long: number }

// The corners where cells meet, and the stretches between them: all the streets that there might be.
export class CityNet {
  readonly at = new Map<string, Point>();
  readonly all = new Map<string, Stretch>();
  private readonly from = new Map<string, Stretch[]>();
  constructor(readonly cells: readonly Cell[]) {
    for (const { n, of, beside, ends } of cells) {
      for (const [i, p] of of.entries()) {
        const next = (i + 1) % of.length, a = ends[i]!, b = ends[next]!, q = of[next]!;
        if (!this.at.has(a)) { this.at.set(a, p); }
        if (a === b) { continue; }
        const key = CityNet.key(a, b);
        if (!this.all.has(key)) { this.put({ id: key, ends: [a, b], between: [n, beside[i]!],
          long: Math.hypot(q[0] - p[0], q[1] - p[1]) }); }
      }
    }
  }
  static key(a: string, b: string): string { return a < b ? `${a}|${b}` : `${b}|${a}`; }
  put(one: Stretch): void {
    this.all.set(one.id, one);
    for (const end of one.ends) { this.from.set(end, [...this.from.get(end) ?? [], one]); }
  }
  about(end: string): readonly Stretch[] { return this.from.get(end) ?? []; }
  // The corner nearest a place, of those that will do.
  near([x, y]: Point, will: (end: string, at: Point) => boolean = () => true): string {
    let best = '', least = Infinity;
    for (const [end, at] of this.at) {
      const far = Math.hypot(at[0] - x, at[1] - y);
      if (far < least && will(end, at)) { [best, least] = [end, far]; }
    }
    return best;
  }
  // The best way from a corner to any of some others, by what each stretch costs; none where there is none.
  way(from: string, to: ReadonlySet<string>, cost: (one: Stretch) => number): Stretch[] {
    const far = new Map([[from, 0]]), by = new Map<string, Stretch>(), open = new Set([from]);
    while (open.size) {
      const at = [...open].reduce((a, b) => far.get(b)! < far.get(a)! ? b : a);
      open.delete(at);
      if (to.has(at)) { return this.back(at, by); }
      for (const one of this.about(at)) {
        const next = one.ends[0] === at ? one.ends[1] : one.ends[0], is = far.get(at)! + cost(one);
        if (is < (far.get(next) ?? Infinity)) { far.set(next, is); by.set(next, one); open.add(next); }
      }
    }
    return [];
  }
  private back(end: string, by: ReadonlyMap<string, Stretch>): Stretch[] {
    const out: Stretch[] = [];
    for (let at = end, one = by.get(at); one; one = by.get(at)) {
      out.push(one);
      at = one.ends[0] === at ? one.ends[1] : one.ends[0];
      if (out.length > 2000) { break; }
    }
    return out.reverse();
  }
  // Whether a stretch is at the water.
  static bank({ between }: Stretch): boolean { return between.includes(CityCells.river); }
}
