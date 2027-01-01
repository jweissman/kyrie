import type { Point } from '../plan-types';
import { Convexes, type Convex, type Sided } from './convex';

// A seed that a cell grows about; of: what it belongs to already, if anything.
export interface Seed { at: Point; of?: string }
// A cell: all that is nearer to its seed than to any other, on its own bank. beside: what is over each of its sides,
// another cell by its number, or -1 where the land ends and -2 at the river. ends: the names of its corners, each the
// same for every cell that meets there.
export interface Cell { n: number; seed: Seed; of: Convex; beside: readonly number[]; ends: readonly string[] }

// The sheet of a city, cut into cells by seeds: no two overlap, and there is nothing between them.
export class CityCells {
  static readonly edge = -1;
  static readonly river = -2;
  // reach: the left, the top, the right and the bottom of the land; bank: how far the river's banks are from its middle.
  static of(seeds: readonly Seed[], [l, t, r, b]: readonly [number, number, number, number], bank: number): Cell[] {
    const named = new Map<string, { at: Point; name: string }[]>();
    return seeds.map((seed, n): Cell => {
      const [x, d] = seed.at, north = d < 0;
      const own = Convexes.box(north ? [l, t, r - l, -bank - t] : [l, bank, r - l, b - bank]);
      let now: Sided = { of: own, sides: north ? [-1, -1, -2, -1] : [-2, -1, -1, -1] };
      const near = seeds.map(({ at }, i) => ({ i, far: Math.hypot(at[0] - x, at[1] - d) }))
        .filter(({ i }) => i !== n && seeds[i]!.at[1] < 0 === north).sort((p, q) => p.far - q.far);
      for (const { i, far } of near) {
        if (far > 2 * Math.max(...now.of.map(([u, v]) => Math.hypot(u - x, v - d)))) { break; }
        now = Convexes.cut(now, this.between(seed.at, seeds[i]!.at), i);
      }
      return { n, seed, of: now.of, beside: now.sides, ends: now.of.map(at => this.end(named, at)) };
    });
  }
  // Half way from one place to another, square to the way there, with the first on its right.
  private static between([ax, ay]: Point, [bx, by]: Point): [Point, Point] {
    const at: Point = [(ax + bx) / 2, (ay + by) / 2], [dx, dy] = [bx - ax, by - ay];
    return [at, [at[0] - dy, at[1] + dx]];
  }
  // Corners hardly apart are one and the same: four cells often meet at one, and each would name it by three of them.
  private static end(named: Map<string, { at: Point; name: string }[]>, [x, y]: Point): string {
    const near = [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => named.get(`${Math.floor(x / 4) + i} ${Math.floor(y / 4) + j}`)
      ?? [])).find(({ at: [u, v] }) => Math.hypot(u - x, v - y) < 1.5);
    if (near) { return near.name; }
    const key = `${Math.floor(x / 4)} ${Math.floor(y / 4)}`, name = `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`;
    named.set(key, [...named.get(key) ?? [], { at: [x, y], name }]);
    return name;
  }
}
