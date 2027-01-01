import type { Point, StructureMass } from 'kyr-cartographer';
import { Squares, type Rect } from './squares';

// One floor of a ward: where it is gone on, how high it lies, what is built there, and the stairs that go down from it.
// wood: which floor it is, of one of boards, which has a rail, and a rim under that, each told by itself.
interface Edged { size: Point; floored: readonly Rect[]; up: number; masses: readonly StructureMass[];
  stairs: readonly Rect[]; wood?: number | undefined }

// The low walls that are looked over from a walk, a roof or a quay: where there is a drop past it, and nowhere else. A
// street with houses on it has none, for a wall about all of a floor is the kerb of a corridor.
export class WardEdges {
  private static readonly thick = 0.36;
  private static readonly high = 0.85;
  // How much higher than the floor a thing goes that is a wall to it already.
  private static readonly wall = 0.5;
  static of({ size, floored, up, masses, stairs, wood }: Edged): Omit<StructureMass, 'id'>[] {
    const [wide, tall] = size,
      built = masses.filter(m => !m.form && m.from <= up && m.to > up + this.wall).map(m => this.box(m));
    const inner: Rect = [1, 1, wide - 2, tall - 2], on = new Squares(size, floored).less(built).less(stairs);
    // What is past it is a drop, if it is neither the same floor nor something taller, nor out of it all.
    const drop = new Squares(size, [inner]).less(floored).less(built);
    const all = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const).flatMap(way => this.along(size, way, (x, y) =>
      on.has(x, y) && drop.has(x + way[0], y + way[1])));
    return all.flatMap(rect => wood === undefined ? [this.put(rect, [up - 0.5, up + this.high], { blind: true })]
      : [this.put(rect, [up, up + 0.95], { form: 'rail', carries: wood }),
        this.put(rect, [up - 0.45, up], { form: 'rim', carries: wood })]);
  }
  private static put([x, y, w, h]: Rect, [from, to]: readonly [number, number],
    look: Partial<StructureMass>): Omit<StructureMass, 'id'> {
    return { from, to, outline: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], roof: 'flat', stuff: 'stone',
      ...look };
  }
  private static box({ outline }: StructureMass): Rect {
    const [[x, y], , [r, b]] = outline as [Point, Point, Point];
    return [x, y, r - x, b - y];
  }
  // Every run of squares side by side that have such an edge, as the wall on it.
  private static along([wide, tall]: Point, [dx, dy]: readonly [number, number],
    has: (x: number, y: number) => boolean): Rect[] {
    const out: Rect[] = [], { thick } = this, [lines, long] = dy ? [tall, wide] : [wide, tall];
    for (let line = 0; line < lines; line++) {
      for (let at = 0, from = -1; at <= long; at++) {
        const here = at < long && (dy ? has(at, line) : has(line, at));
        if (here && from < 0) { from = at; }
        if (here || from < 0) { continue; }
        const past = line + (dx + dy > 0 ? 1 : -thick);
        out.push(dy ? [from, past, at - from, thick] : [past, from, thick, at - from]);
        from = -1;
      }
    }
    return out;
  }
}
