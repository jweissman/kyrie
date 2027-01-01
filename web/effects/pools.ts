import type { Block } from './blocks';
import type { Box, Effect, Point } from './effect-types';
import { Noise } from './noise';

// Still water, as an arena's sheet tells of it (scripts/arenas): its edge, on the floor; as much of it as the near side
// of its rim does not hide, as it is drawn; and how deep it is, in squares. Its surface is level with the floor.
export interface Pool { name: string; at: readonly Point[]; seen: readonly Point[]; deep: number }
// A ring that a step sent out: from where, when, and how strongly.
export interface Ring { at: Point; since: number; strong: number }

// What there is to know of the water of a place, by plain values alone (DR-692).
export class Pools {
  // How long a ring is seen, in seconds; and how many are seen together at the most.
  static readonly rings = { seconds: 5, most: 8 };
  // How far from its edge it has its whole depth, in squares.
  private static readonly shelves = 0.6;
  constructor(readonly all: readonly Pool[]) {}
  static box({ seen }: Pool): Box {
    const [xs, ys] = [seen.map(p => p[0]), seen.map(p => p[1])];
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  // How far somebody at a place is down in the water, in squares: none on the floor, and the whole depth a step in.
  sunk(at: Point): number {
    return Math.max(0, ...this.all.map(({ at: edge, deep }) => {
      const far = Pools.within(at, edge) ? Pools.far(at, edge) : 0, part = Math.min(1, far / Pools.shelves);
      return deep * part * part * (3 - 2 * part);
    }));
  }
  private static within([x, y]: Point, line: readonly Point[]): boolean {
    return line.filter(([ax, ay], i) => {
      const [bx, by] = line[(i + 1) % line.length]!;
      return ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax;
    }).length % 2 === 1;
  }
  private static far([x, y]: Point, line: readonly Point[]): number {
    return Math.min(...line.map(([ax, ay], i) => {
      const [bx, by] = line[(i + 1) % line.length]!, [dx, dy] = [bx - ax, by - ay];
      const part = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(ax + part * dx - x, ay + part * dy - y);
    }));
  }
  // Which of what stands beyond a pool is seen in it: the middle of each, half its width and the foot of its near side.
  // The floors are drawn with the pillars cut low, and the water has the whole of them, up into the dark.
  static mirrored(pool: Pool, all: readonly Block[]): number[][] {
    const [l, t, r] = Pools.box(pool);
    return all.filter(({ box: [a, , b, foot] }) => a < r + 1 && b > l - 1 && foot < t && foot > t - 16)
      .map(({ box: [a, , b, foot] }) => [(a + b) / 2, (b - a) / 2, foot, 0]);
  }
  // Which fires beyond a pool, and not far from it, are thrown back to whoever looks over its near rim: where each is,
  // and how bright.
  static burning(pool: Pool, fires: readonly Effect[]): number[][] {
    const [l, t, r, b] = Pools.box(pool), [x, y] = [(l + r) / 2, (t + b) / 2], far = (e: Effect) =>
      Math.hypot(e.at[0] - x, e.at[1] - y);
    return fires.filter(e => e.at[1] < y && far(e) < (r - l) / 2 + 22).sort((a, c) => far(a) - far(c))
      .map(e => [...e.at, 0, e.bright ?? 1]);
  }
  // How far the surface leans aside at a place and a time, as the shader has it (water-shader's leans).
  static leans([x, y]: Point, seconds: number): number {
    return Noise.at(x * 0.7 + seconds * 0.11, y * 1.7 - seconds * 0.16)
      + 0.45 * Noise.at(x * 2.3 - seconds * 0.13, y * 4.1 + seconds * 0.25);
  }
}
