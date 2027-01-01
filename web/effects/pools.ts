import type { Block } from './blocks';
import type { Box, Effect, Point } from './effect-types';
import { Noise } from './noise';
import { Spans } from './spans';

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
  // How far from it its light is thrown on somebody, in squares.
  private static readonly throws = 3.5;
  // The box of each one's edge: nearly everybody is out of all of them.
  private readonly boxes: readonly Box[];
  constructor(readonly all: readonly Pool[]) { this.boxes = all.map(p => Spans.box(p.at)); }
  private static readonly boxes = new WeakMap<Pool, Box>();
  static edges(line: readonly Point[]): Box { return Spans.box(line); }
  static box(pool: Pool): Box {
    const box = Pools.boxes.get(pool) ?? Spans.box(pool.seen);
    Pools.boxes.set(pool, box);
    return box;
  }
  // How far somebody at a place is down in the water, in squares: none on the floor, and the whole depth a step in.
  sunk(at: Point): number {
    const known = this.sinks.get(at);
    if (known !== undefined) { return known; }
    let sunk = 0;
    for (const [i, { at: edge, deep }] of this.all.entries()) {
      const [left, top, right, under] = this.boxes[i]!;
      if (at[0] < left || at[0] > right || at[1] < top || at[1] > under) { continue; }
      const part = Math.min(1, Pools.inward(at, edge) / Pools.shelves);
      sunk = Math.max(sunk, deep * part * part * (3 - 2 * part));
    }
    this.sinks.set(at, sunk);
    return sunk;
  }
  // Asked of a place several times in a frame, and found once.
  private readonly sinks = new WeakMap<Point, number>();
  // How much of the light that the water throws comes to somebody at a place: all of it in the water and at its edge,
  // and none a few steps off.
  near(at: Point): number {
    const { throws } = Pools;
    let most = 0;
    for (const [i, { at: edge }] of this.all.entries()) {
      const [left, top, right, under] = this.boxes[i]!;
      const [x, y] = at;
      if (x < left - throws || x > right + throws || y < top - throws || y > under + throws) { continue; }
      most = Math.max(most, Math.min(1, 1 + Pools.within(at, edge) / throws));
    }
    return most;
  }
  // How far within a line a place is from it, and none for one outside it.
  private static inward(at: Point, line: readonly Point[]): number { return Math.max(0, Pools.within(at, line)); }
  // The same, and less than nothing outside it. It is asked of everybody, several times in a frame, and makes nothing.
  static within([x, y]: Point, line: readonly Point[]): number {
    let least = Infinity, within = false, from = line.at(-1)!;
    for (const to of line) {
      const ax = from[0], ay = from[1], dx = to[0] - ax, dy = to[1] - ay;
      if (ay > y !== to[1] > y && x < dx * (y - ay) / dy + ax) { within = !within; }
      const part = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      least = Math.min(least, Math.hypot(ax + part * dx - x, ay + part * dy - y));
      from = to;
    }
    return within ? least : -least;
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
    const [l, t, r, b] = Pools.box(pool), [x, y] = [(l + r) / 2, (t + b) / 2];
    return fires.map(e => ({ ...e, far: Math.hypot(e.at[0] - x, e.at[1] - y) }))
      .filter(e => e.at[1] < y && e.far < (r - l) / 2 + 22).sort((a, c) => a.far - c.far)
      .map(e => [...e.at, 0, e.bright ?? 1]);
  }
  // How far the surface leans aside at a place and a time, as the shader has it (water-shader's leans).
  static leans([x, y]: Point, seconds: number): number {
    return Noise.at(x * 0.7 + seconds * 0.11, y * 1.7 - seconds * 0.16)
      + 0.45 * Noise.at(x * 2.3 - seconds * 0.13, y * 4.1 + seconds * 0.25);
  }
}
