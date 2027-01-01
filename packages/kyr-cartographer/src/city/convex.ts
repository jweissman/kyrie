import type { Point } from '../plan-types';

// Outlines with no corner that goes in, by their corners in order, clockwise as the page lies. A city is cut from such,
// since a straight cut through one leaves two of them.
export type Convex = readonly Point[];

// The same with a name for each of its sides, a number, the first from its first corner to its second.
export interface Sided { of: Convex; sides: readonly number[] }

export class Convexes {
  static box([x, y, w, h]: readonly [number, number, number, number]): Convex {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  static size(of: Convex): number {
    let sum = 0;
    for (const [i, [x, y]] of of.entries()) { const [u, v] = of[(i + 1) % of.length]!; sum += x * v - u * y; }
    return Math.abs(sum) / 2;
  }
  static middle(of: Convex): [number, number] {
    let [sum, mx, my] = [0, 0, 0];
    for (const [i, [x, y]] of of.entries()) {
      const [u, v] = of[(i + 1) % of.length]!, by = x * v - u * y;
      sum += by; mx += (x + u) * by; my += (y + v) * by;
    }
    return Math.abs(sum) < 1e-9 ? [...of[0]!] : [mx / (3 * sum), my / (3 * sum)];
  }
  // How far a place is over a line through two others, to the right of whoever goes from the one to the other.
  static over([ax, ay]: Point, [bx, by]: Point, [x, y]: Point): number {
    return ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / (Math.hypot(bx - ax, by - ay) || 1);
  }
  // What of an outline is to the right of a line, with a name to each of its sides: that it had, its number if it had
  // none, or the cut's own (own).
  static cut({ of, sides }: Sided, [a, b]: readonly [Point, Point], own: number): Sided {
    const out: Point[] = [], from: number[] = [];
    for (let i = 0; i < of.length; i++) {
      const p = of[i]!, q = of[(i + 1) % of.length]!, [u, v] = [this.over(a, b, p), this.over(a, b, q)];
      if (u >= 0) { out.push(p); from.push(sides[i]!); }
      if (u >= 0 === v >= 0) { continue; }
      const t = u / (u - v);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      from.push(u >= 0 ? own : sides[i]!);
    }
    return out.length < 3 ? { of: [], sides: [] } : { of: out, sides: from };
  }
  static named(of: Convex): Sided { return { of, sides: of.map((_, i) => i) }; }
  // A side moved in, as a line, so far.
  static moved(a: Point, b: Point, far: number): [Point, Point] {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / long * far, ny = (b[0] - a[0]) / long * far;
    return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]];
  }
  // An outline drawn in, each side by its own measure, and named as it was.
  static within({ of, sides }: Sided, by: (side: number) => number): Sided {
    let now: Sided = { of, sides };
    for (const [i, a] of of.entries()) {
      const b = of[(i + 1) % of.length]!, far = by(sides[i]!);
      if (far && Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6) { now = this.cut(now, this.moved(a, b, far), sides[i]!); }
    }
    return now;
  }
  // An outline drawn out all round.
  static without(of: Convex, far: number): Convex {
    const lines = of.map((a, i) => this.moved(a, of[(i + 1) % of.length]!, -far));
    return of.map((p, i) => {
      const [a, b] = lines[(i + of.length - 1) % of.length]!, [c, d] = lines[i]!;
      const u = this.over(a, b, c), v = this.over(a, b, d);
      return Math.abs(u - v) < 1e-6 ? c : [c[0] + (d[0] - c[0]) * u / (u - v), c[1] + (d[1] - c[1]) * u / (u - v)] as Point;
    }).filter((_, i) => of[i] !== undefined);
  }
  // An outline drawn out all round.
  static without(of: Convex, far: number): Convex {
    const lines = of.map((a, i) => this.moved(a, of[(i + 1) % of.length]!, -far));
    return of.map((p, i) => {
      const [a, b] = lines[(i + of.length - 1) % of.length]!, [c, d] = lines[i]!;
      const u = this.over(a, b, c), v = this.over(a, b, d);
      return Math.abs(u - v) < 1e-6 ? c : [c[0] + (d[0] - c[0]) * u / (u - v), c[1] + (d[1] - c[1]) * u / (u - v)] as Point;
    }).filter((_, i) => of[i] !== undefined);
  }
  static holds(of: Convex, at: Point): boolean {
    return of.every((p, i) => this.over(p, of[(i + 1) % of.length]!, at) >= 0);
  }
  // The way of its longest side, as a step of one, and how long and how broad it is by that.
  static lies(of: Convex): { way: Point; long: number; broad: number } {
    let best = 0, way: Point = [1, 0];
    for (const [i, a] of of.entries()) {
      const b = of[(i + 1) % of.length]!, long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (long > best) { [best, way] = [long, [(b[0] - a[0]) / long, (b[1] - a[1]) / long]]; }
    }
    const [long, broad] = [way, [-way[1], way[0]] as Point].map(w => this.along(of, w));
    return { way, long: long!, broad: broad! };
  }
  // How far an outline goes, one way.
  static along(of: Convex, [dx, dy]: Point): number {
    const all = of.map(([x, y]) => x * dx + y * dy);
    return Math.max(...all) - Math.min(...all);
  }
  // Corners that are hardly apart made one.
  static tidy({ of, sides }: Sided, near = 0.3): Sided {
    const far = of.map(([x, y], i) => Math.hypot(of[(i + 1) % of.length]![0] - x, of[(i + 1) % of.length]![1] - y) > near);
    return { of: of.filter((_, i) => far[i]), sides: sides.filter((_, i) => far[i]) };
  }
  // Whether two of them share any of the floor but a line.
  static meet(p: Convex, q: Convex, by = 0.15): boolean {
    return ![[p, q], [q, p]].some(([a, b]) => a!.some((at, i) =>
      b!.every(c => this.over(at, a![(i + 1) % a!.length]!, c) <= by)));
  }
}
