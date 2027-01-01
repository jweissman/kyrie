import type { Point } from './effect-types';

// A part of a foot from one line down the floor to another, with nothing of it left out between: its further edge and
// its nearer, each from left to right.
export interface Slab { far: readonly [Point, Point]; near: readonly [Point, Point] }

// What stands, cut down the floor wherever its outline turns, so that each part of it can be told by the row that its
// own back is at. A wall that goes down the floor is long: told as one by the row of its near end, it would hide
// whoever goes along beside it.
export class Slabs {
  // What is narrower than this is nothing, in squares.
  private static readonly least = 1e-6;
  // How far past the back of it somebody may reach who stands behind it, in squares.
  private static readonly past = 0.35;
  static of(foot: readonly Point[]): Slab[] {
    const cuts = [...new Set(foot.map(([x]) => x))].sort((a, b) => a - b), out: Slab[] = [];
    for (const [i, from] of cuts.entries()) {
      const to = cuts[i + 1];
      if (to === undefined || to - from < Slabs.least) { continue; }
      const edges = Slabs.across(foot, [from, to]);
      for (let k = 1; k < edges.length; k += 2) { out.push({ far: edges[k - 1]!, near: edges[k]! }); }
    }
    return out;
  }
  // The edges that go all the way from one line to the other, the furthest first.
  private static across(foot: readonly Point[], [from, to]: readonly [number, number]): (readonly [Point, Point])[] {
    return foot.flatMap((a, i) => {
      const [[x, y], [far, high]] = [a, foot[(i + 1) % foot.length]!].sort((p, q) => p[0] - q[0]) as [Point, Point];
      if (x > from + Slabs.least || far < to - Slabs.least) { return []; }
      const [one, two] = [from, to].map(at => [at, y + (high - y) * (at - x) / (far - x)] as const);
      return [[one!, two!] as const];
    }).sort((a, b) => a[0][1] + a[1][1] - b[0][1] - b[1][1]);
  }
  // The row that one is told by: whoever stands behind it is further off than that, and whoever is beside it nearer.
  static row({ far, near }: Slab): number {
    return Math.min(Math.max(far[0][1], far[1][1]) + Slabs.past, Math.max(near[0][1], near[1][1]));
  }
}
