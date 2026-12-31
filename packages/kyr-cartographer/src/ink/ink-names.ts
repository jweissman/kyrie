import type { Box, FloorPlan, PlanRoom, PlanWay, Point } from '../plan-types';
import { InkPath } from './ink-path';

// A name laid on a drawing: its lines, the middle of the first of them, and how tall they are, all in the drawing's
// units.
export interface InkName { id: string; lines: string[]; at: Point; size: number; inside?: true }

// Where the names go: outside the wall where there is room for one, clear of every room, wall, stair and other name;
// and where there is none, on its own floor, clear of the other names.
export class InkNames {
  // How wide a letter is, one with another, for how tall it is.
  private static readonly letter = 0.47;
  private readonly taken: Box[];
  private readonly names: InkName[] = [];
  private readonly width: number;
  private constructor(plan: FloorPlan, private readonly frame: Box, private readonly size: number) {
    this.width = plan.width;
    this.taken = [...plan.floor.flatMap((lying, s): Box[] => lying
      ? [InkNames.wall([s % plan.width, Math.floor(s / plan.width), 1, 1])] : []),
      ...plan.leaving.map(l => InkNames.wall(l.at))];
  }
  // A wall is thick about what is open, stands over it where it is behind, and has a foot below it where it is before:
  // so far that a name may stand on no more than the dark end of it.
  private static wall([x, y, w, h]: Box): Box {
    const { unit } = InkPath;
    return [(x - 0.5) * unit, (y - 1.45) * unit, (w + 1) * unit, (h + 2.75) * unit];
  }
  // names: what each place is called, by its id, and those of the places that ways go on to. first: which of them are
  // written before the rest, all of them where it is not said; one of the rest is written outside the wall or not at
  // all. Of a place that several ways go on to, the name is written once. north: where the mark that
  // says which way is north would stand; it is laid before any name, at the nearest place to that clear of the walls.
  static of(plan: FloorPlan, names: Readonly<Record<string, string>>,
    { frame, size, first, north }: { frame: Box; size: number;
    first?: ReadonlySet<string>; north?: Box }): { names: InkName[]; north?: Point } {
    const laid = new InkNames(plan, frame, size), called = plan.rooms.filter(r => names[r.id]);
    const mark = north && laid.north(north);
    for (const room of called) { if (first?.has(room.id) !== false) { laid.room(room, names[room.id]!); } }
    for (const way of plan.ways) {
      const told = way.open === undefined ? '' : InkNames.told(plan, way);
      if (names[told] && !laid.names.some(n => n.id === told)) { laid.end(told, names[told], way.squares.at(-1)!,
        plan.width); }
    }
    for (const room of called) { if (first?.has(room.id) === false) { laid.beside(room, names[room.id]!); } }
    return { names: laid.names, ...mark && { north: mark } };
  }
  private north([x, y, wide, tall]: Box): Point {
    const steps = [0, 0.5, 1, 1.5, 2], at = steps.flatMap(up => steps.map((aside): Point => [x + aside * wide / 2,
      y - up * tall])).find(([left, top]) => this.free([left, top, wide, tall])) ?? [x, y];
    this.taken.push([at[0], at[1], wide, tall]);
    return at;
  }
  // The place a way goes on to: whichever of its two is not drawn.
  static told(plan: FloorPlan, way: PlanWay): string { return plan.rooms.some(r => r.id === way.a) ? way.b : way.a; }
  private beside({ id, at }: PlanRoom, name: string): boolean {
    const box = at.map(n => n * InkPath.unit) as unknown as Box, wide = Math.max(box[2] + 40, this.size * 8);
    return this.about(id, box, [this.broken(name, wide), this.broken(name, this.size * 6)]);
  }
  private room(room: PlanRoom, name: string): void {
    if (!this.beside(room, name)) {
      const box = room.at.map(n => n * InkPath.unit) as unknown as Box;
      const lines = this.broken(name, Math.max(box[2] - 10, this.size * 5));
      const [x, y] = this.within(room, lines), down = this.size * 0.5 - (lines.length - 1) * this.size * 0.52;
      const at: Point = [x, y + down];
      this.names.push({ id: room.id, lines, at, size: this.size, inside: true });
    }
  }
  // Where on its own floor a name is written: in the middle of the place, where that is floor of its own and no other
  // name is there; else at the nearest square to that, well within its walls where it has one so.
  private within(room: PlanRoom, lines: readonly string[]): Point {
    const [x, y, w, h] = room.at, middle: Point = [x + w / 2, y + h / 2], own = new Set(room.squares), { width } = this;
    const about = [1, width - 1, width, width + 1];
    const deep = room.squares.filter(s => about.every(n => own.has(s - n) && own.has(s + n)));
    const near = [...own.has(Math.floor(middle[1]) * width + Math.floor(middle[0])) ? [middle] : [],
      ...[deep, room.squares].flatMap(of => of.map((s): Point => [s % width + 0.5, Math.floor(s / width) + 0.5])
        .sort((a, b) => InkNames.far(a, middle) - InkNames.far(b, middle)))]
      .map(([across, down]): Point => [across * InkPath.unit, down * InkPath.unit]);
    return near.find(at => this.apart(at, lines)) ?? near[0]!;
  }
  private static far(a: Point, b: Point): number { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  // Whether lines written about a point would be clear of every name there is.
  private apart([x, y]: Point, lines: readonly string[]): boolean {
    const [wide, tall] = this.across(lines);
    return this.names.every(n => {
      const [a, b] = this.across(n.lines), its = n.at[1] - n.size * 0.82 + b / 2;
      return Math.abs(n.at[0] - x) * 2 >= a + wide || Math.abs(its - y) * 2 >= b + tall;
    });
  }
  private end(id: string, name: string, square: number, width: number): void {
    const { unit } = InkPath;
    this.about(id, [square % width * unit, Math.floor(square / width) * unit, unit, unit],
      [this.broken(name, this.size * 7)]);
  }
  // How far to a side of its place a name may be, in parts of its width, the least first.
  private static readonly aside = Array.from({ length: 21 }, (_, i) => (i % 2 ? -1 : 1) * Math.ceil(i / 2) / 20);
  // Below it, above it and beside it, in that order, with its middle over the middle or a little to a side.
  private about(id: string, [x, y, w, h]: Box, ways: string[][]): boolean {
    const { unit } = InkPath;
    for (const lines of ways) {
      const [wide, tall] = this.across(lines), under = y + h + 1.35 * unit, over = y - 1.5 * unit - tall, middle = y
        + h / 2 - tall / 2;
      const steps = InkNames.aside.map(q => x + w / 2 - wide / 2 + q * Math.max(w, wide));
      const at: Point[] = [...steps.map((left): Point => [left, under]), ...steps.map((left): Point => [left, over]),
        [x + w + 0.75 * unit, middle], [x - 0.75 * unit - wide, middle]];
      const free = at.find(([left, top]) => this.free([left, top, wide, tall]));
      if (free) {
        this.taken.push([free[0], free[1], wide, tall]);
        this.names.push({ id, lines, at: [free[0] + wide / 2, free[1] + this.size * 0.82], size: this.size });
        return true;
      }
    }
    return false;
  }
  private across(lines: readonly string[]): Point {
    return [lines.reduce((most, line) => Math.max(most, line.length), 0) * this.size * InkNames.letter
      + 4, (lines.length * 1.05) * this.size];
  }
  private free([x, y, w, h]: Box): boolean {
    const [left, top, wide, tall] = this.frame;
    return x >= left && y >= top && x + w <= left + wide && y + h <= top + tall
      && this.taken.every(([a, b, c, d]) => x >= a + c || a >= x + w || y >= b + d || b >= y + h);
  }
  // Broken into lines no longer than this, at its words.
  private broken(name: string, wide: number): string[] {
    const lines: string[] = [];
    for (const word of name.split(' ')) {
      const last = lines.at(-1), most = wide / this.size / InkNames.letter;
      if (last !== undefined && last.length + 1 + word.length <= most) { lines[lines.length - 1] = `${last} ${word}`; }
      else { lines.push(word); }
    }
    return lines;
  }
}
