import { Chance } from './chance';
import type { PlanRoom, Point } from './plan-types';
import { PlanWalls } from './plan-walls';

type Line = readonly Point[];
// A length of one, across the plan and down it.
export type Heading = Point;

// Where a way told by its own shape goes through a wall, at whatever angle: which way it goes, how far on it leaves its
// room, and so much of it cut off.
export class PlanMouths {
  private static readonly hand = new Chance('broken ends');
  // Which way it goes: along its own sides, the nearer of the two to where it is said to be going.
  static heading(line: Line, toward: Point): Heading {
    const [a, b, c] = line as readonly [Point, Point, Point];
    const own = (line.length === 4 ? [this.unit(a, b), this.unit(b, c)] : [this.unit([0, 0], toward)])
      .map((u): Heading => this.on(u, toward) < 0 ? [-u[0], -u[1]] : u);
    return own.reduce((p, q) => this.on(q, toward) > this.on(p, toward) ? q : p);
  }
  private static unit([ax, ay]: Point, [bx, by]: Point): Heading {
    const long = Math.hypot(bx - ax, by - ay) || 1;
    return [(bx - ax) / long, (by - ay) / long];
  }
  // How far on that way a point is.
  static on([x, y]: Point, [u, v]: Heading): number { return x * u + y * v; }
  static reach(line: Line, to: Heading): readonly [from: number, to: number] {
    return line.reduce<[number, number]>(([a, b], p) => [Math.min(a, this.on(p, to)), Math.max(b, this.on(p, to))],
      [Infinity, -Infinity]);
  }
  // What of a shape is no farther on than an edge; or, between two of them, what is past the first as well.
  static cut(line: Line, to: Heading, edge: number): Point[] {
    return line.flatMap((p, i) => {
      const from = line[(i + line.length - 1) % line.length]!;
      const [a, b] = [this.on(from, to) - edge, this.on(p, to) - edge], t = a / (a - b);
      const crossed: Point[] = a * b < 0 ? [[from[0] + (p[0] - from[0]) * t, from[1] + (p[1] - from[1]) * t]] : [];
      return b <= 0 ? [...crossed, p] : crossed;
    });
  }
  static between(line: Line, to: Heading, [from, end]: Point): Point[] {
    return this.cut(this.cut(line, to, end), [-to[0], -to[1]], -from);
  }
  // A point of the middle of it, so far on.
  static middle(line: Line, to: Heading, on: number): Point {
    const across: Heading = [-to[1], to[0]], [low, high] = this.reach(line, across), aside = (low + high) / 2;
    return [to[0] * on + across[0] * aside, to[1] * on + across[1] * aside];
  }
  // How far on the middle of it leaves its room.
  static leaves(line: Line, to: Heading, room: PlanRoom): number {
    const [from, end] = this.reach(line, to), step = 0.05;
    let on = from;
    while (on < end && !this.within(room, this.middle(line, to, on))) { on += step; }
    if (on >= end) { return from; }
    while (on < end && this.within(room, this.middle(line, to, on))) { on += step; }
    return on;
  }
  static within({ outline, hole }: PlanRoom, [x, y]: Point): boolean {
    return PlanWalls.holds(outline, x, y) && !(hole && PlanWalls.holds(hole, x, y));
  }
  // The same as cut, and its end broken: stone by stone, some farther gone than others.
  static broken(line: Line, to: Heading, edge: number): Point[] {
    const cut = this.cut(line, to, edge), last = new Set(cut.filter(p => Math.abs(this.on(p, to) - edge) < 1e-6));
    return cut.flatMap((p, i): Point[] => {
      const from = cut[(i + cut.length - 1) % cut.length]!;
      if (!last.has(p) || !last.has(from)) { return [p]; }
      const parts = Math.max(3, Math.round(Math.hypot(p[0] - from[0], p[1] - from[1]) / 0.3));
      return Array.from({ length: parts }, (_, k) => {
        const back = 0.42 * this.hand.at(k, Math.round((p[0] + p[1]) * 8));
        return [k, k + 1].map((n): Point => [from[0] + (p[0] - from[0]) * n / parts - to[0] * back,
          from[1] + (p[1] - from[1]) * n / parts - to[1] * back]);
      }).flat();
    });
  }
}
