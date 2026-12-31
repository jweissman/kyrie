import type { Box, FloorPlan, PlanRoom, Point } from '../plan-types';
import { PlanWalls } from '../plan-walls';
import { InkPath } from './ink-path';

// The ground that names are written on, in the drawing's units: what of it is taken, and where there is room for one.
export class InkGround {
  // How wide a letter is, one with another, for how tall it is.
  private static readonly letter = 0.47;
  // How far apart places of a kind may be and still stand together, in squares.
  private static readonly apart = 2;
  // How much of the wall about a floor a name on that floor may stand over, in squares.
  private static readonly over = 0.35;
  private readonly taken: Box[];
  // And what a name on a floor has to be clear of.
  private readonly written: Box[] = [];
  constructor(private readonly plan: FloorPlan, private readonly frame: Box) {
    const { floor, width, leaving, shapes } = plan, yards = shapes?.yards ?? [];
    this.taken = [...floor.flatMap((lying, s): Box[] => lying
      ? [InkGround.wall([s % width, Math.floor(s / width), 1, 1])] : []),
      ...leaving.map(l => InkGround.wall(l.at)), ...yards.flatMap(({ outline }) => floor.flatMap((_, s): Box[] => {
        const at: Point = [s % width + 0.5, Math.floor(s / width) + 0.5];
        return PlanWalls.holds(outline, at[0], at[1]) ? [InkGround.wall([at[0] - 0.5, at[1] - 0.5, 1, 1])] : [];
      }))];
  }
  // A wall is thick about what is open, stands over it where it is behind, and has a foot below it where it is before:
  // so far that a name may stand on no more than the dark end of it.
  private static wall([x, y, w, h]: Box): Box {
    const { unit } = InkPath;
    return [(x - 0.5) * unit, (y - 1.45) * unit, (w + 1) * unit, (h + 2.75) * unit];
  }
  // Those of these places that stand together, each no farther than a wall from another, the most of them first.
  static together(all: readonly PlanRoom[]): PlanRoom[][] {
    const left = new Set(all), out: PlanRoom[][] = [];
    for (const first of left) {
      const own = new Set([first]);
      for (const r of own) { for (const o of left) { if (this.far(r.at, o.at) <= this.apart) { own.add(o); } } }
      for (const r of own) { left.delete(r); }
      out.push([...own]);
    }
    return out.sort((a, b) => b.length - a.length);
  }
  private static far([x, y, w, h]: Box, [a, b, c, d]: Box): number {
    return Math.hypot(Math.max(0, a - x - w, x - a - c), Math.max(0, b - y - h, y - b - d));
  }
  // The box about places, in the drawing's units.
  static about(rooms: readonly PlanRoom[]): Box {
    const { unit } = InkPath, none = [Infinity, Infinity, -Infinity, -Infinity] as const;
    const [l, t, r, f] = rooms.reduce(([a, b, c, d], { at: [x, y, w, h] }) =>
      [Math.min(a, x), Math.min(b, y), Math.max(c, x + w), Math.max(d, y + h)] as const, none);
    return [l * unit, t * unit, (r - l) * unit, (f - t) * unit];
  }
  static across(lines: readonly string[], size: number): Point {
    return [lines.reduce((most, line) => Math.max(most, line.length), 0) * size * this.letter + size * 0.5,
      lines.length * 1.05 * size];
  }
  // Broken into lines no longer than this, at its words.
  static broken(name: string, wide: number, size: number): string[] {
    const lines: string[] = [], most = wide / size / this.letter;
    for (const word of name.split(' ')) {
      const last = lines.at(-1);
      if (last !== undefined && last.length + 1 + word.length <= most) { lines[lines.length - 1] = `${last} ${word}`; }
      else { lines.push(word); }
    }
    return lines;
  }
  take(box: Box): void { this.taken.push(box); this.written.push(box); }
  north([x, y, wide, tall]: Box): Point {
    const steps = [0, 0.5, 1, 1.5, 2], at = steps.flatMap(up => steps.map((aside): Point => [x + aside * wide / 2,
      y - up * tall])).find(([left, top]) => this.free([left, top, wide, tall])) ?? [x, y];
    this.take([at[0], at[1], wide, tall]);
    return at;
  }
  // How far to a side of its place a name may be, in parts of its width, the least first.
  private static readonly aside = Array.from({ length: 21 }, (_, i) => (i % 2 ? -1 : 1) * Math.ceil(i / 2) / 20);
  // Below it, above it and beside it, in that order, with its middle over the middle or a little to a side. own: the
  // places it is the name of, which it is to be nearer to than to any other.
  beside([x, y, w, h]: Box, [wide, tall]: Point, own?: ReadonlySet<string>): Point | undefined {
    const { unit } = InkPath, under = y + h + 1.35 * unit, over = y - 1.5 * unit - tall, middle = y + h / 2 - tall / 2;
    const steps = InkGround.aside.map(q => x + w / 2 - wide / 2 + q * Math.max(w, wide));
    const at: Point[] = [...steps.map((left): Point => [left, under]), ...steps.map((left): Point => [left, over]),
      [x + w + 0.75 * unit, middle], [x - 0.75 * unit - wide, middle]];
    return at.find(([left, top]) => this.free([left, top, wide, tall])
      && (!own || this.nearest([left, top, wide, tall], own)));
  }
  private nearest([x, y, w, h]: Box, own: ReadonlySet<string>): boolean {
    const { unit } = InkPath, [a, b, c, d] = [x / unit, y / unit, w / unit, h / unit], all = this.plan.rooms;
    return [[a, b, c, d] as const, [a + c / 2, b + d / 2, 0, 0] as const].every(box => {
      const [mine, other] = [true, false].map(its => all.reduce((least, r) => own.has(r.id) === its
        ? Math.min(least, InkGround.far(r.at, box)) : least, Infinity));
      return mine! <= other! + 0.01;
    });
  }
  // The corner of so much floor of a place's own, the nearest to its middle, that has no name on it.
  inside({ at: [x, y, w, h], squares }: PlanRoom, [wide, tall]: Point): Point | undefined {
    const { unit } = InkPath, { width } = this.plan, own = new Set(squares), mx = x + w / 2, my = y + h / 2;
    const half: Point = [wide / unit / 2, tall / unit / 2];
    const [aside, up] = half.map(n => n - Math.min(InkGround.over, n - 0.01)) as [number, number];
    const at = [[mx, my] as const, ...squares.map((s): Point => [s % width + 0.5, Math.floor(s / width) + 0.5])
      .sort((p, q) => Math.hypot(p[0] - mx, p[1] - my) - Math.hypot(q[0] - mx, q[1] - my))].find(([cx, cy]) => {
      for (let v = Math.floor(cy - up); v < cy + up; v++) {
        for (let u = Math.floor(cx - aside); u < cx + aside; u++) { if (!own.has(v * width + u)) { return false; } }
      }
      return this.written.every(([a, b, c, d]) => (cx - half[0]) * unit >= a + c || a >= (cx + half[0]) * unit
        || (cy - half[1]) * unit >= b + d || b >= (cy + half[1]) * unit);
    });
    return at && [(at[0] - half[0]) * unit, (at[1] - half[1]) * unit];
  }
  private free([x, y, w, h]: Box): boolean {
    const [left, top, wide, tall] = this.frame;
    return x >= left && y >= top && x + w <= left + wide && y + h <= top + tall
      && this.taken.every(([a, b, c, d]) => x >= a + c || a >= x + w || y >= b + d || b >= y + h);
  }
}
