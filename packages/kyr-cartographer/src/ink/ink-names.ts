import type { Box, FloorPlan, PlanRoom, PlanWay, Point } from '../plan-types';
import { InkPath } from './ink-path';

// A name laid on a drawing: its lines, the middle of the first of them, and how tall they are, all in the drawing's
// units.
export interface InkName { id: string; lines: string[]; at: Point; size: number; inside?: true }

// Where the names go: outside the wall where there is room for one, clear of every room, wall, stair and other name;
// and where there is none, in the middle of the floor.
export class InkNames {
  private readonly taken: Box[];
  private readonly names: InkName[] = [];
  private constructor(plan: FloorPlan, private readonly frame: Box, private readonly size: number) {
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
  // all. Of a place that several ways go on to, the name is written once. clear: where none may be.
  static of(plan: FloorPlan, names: Readonly<Record<string, string>>,
    { frame, size, first, clear }: { frame: Box; size: number;
    first?: ReadonlySet<string>; clear?: Box }): InkName[] {
    const laid = new InkNames(plan, frame, size), called = plan.rooms.filter(r => names[r.id]);
    if (clear) { laid.taken.push(clear); }
    for (const room of called) { if (first?.has(room.id) !== false) { laid.room(room, names[room.id]!); } }
    for (const way of plan.ways) {
      const told = way.open === undefined ? '' : InkNames.told(plan, way);
      if (names[told] && !laid.names.some(n => n.id === told)) { laid.end(told, names[told], way.squares.at(-1)!,
        plan.width); }
    }
    for (const room of called) { if (first?.has(room.id) === false) { laid.beside(room, names[room.id]!); } }
    return laid.names;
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
      const at: Point = [box[0] + box[2] / 2, box[1] + box[3] / 2 - (lines.length - 1) * this.size * 0.52
        + this.size * 0.5];
      this.names.push({ id: room.id, lines, at, size: this.size, inside: true });
    }
  }
  private end(id: string, name: string, square: number, width: number): void {
    const { unit } = InkPath;
    this.about(id, [square % width * unit, Math.floor(square / width) * unit, unit, unit],
      [this.broken(name, this.size * 7)]);
  }
  // Below it, above it and beside it, in that order, with its middle over the middle or a little to a side.
  private about(id: string, [x, y, w, h]: Box, ways: string[][]): boolean {
    const { unit } = InkPath;
    for (const lines of ways) {
      const [wide, tall] = this.across(lines), under = y + h + 1.35 * unit, over = y - 1.5 * unit - tall, middle = y
        + h / 2 - tall / 2;
      const steps = [0, -0.25, 0.25, -0.375, 0.375, -0.5, 0.5].map(q => x + w / 2 - wide / 2 + q * Math.max(w, wide));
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
    return [lines.reduce((most, line) => Math.max(most, line.length), 0) * this.size * 0.49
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
      const last = lines.at(-1);
      if (last !== undefined && (last.length + 1 + word.length) * this.size * 0.49 <= wide) { lines[lines.length - 1] = `${last} ${word}`; }
      else { lines.push(word); }
    }
    return lines;
  }
}
