import { Ground } from './ground';
import type { Box, FloorPlan, PlanShapes, PlanWay, Point, Side } from './plan-types';
import { PlanWalls } from './plan-walls';

// What is known of a floor: the rooms seen, and the ways and the stairs known of, each by its id. things: which of the
// things of the world's in those rooms, all of them where it is left out. stopped: which of those ways nobody can go
// along now, for a fall or a flood, and not for a door that could be drawn shut.
export interface Known { rooms: ReadonlySet<string>; ways: ReadonlySet<string>; leaving: ReadonlySet<string>;
  things?: ReadonlySet<string>; stopped?: ReadonlySet<string> }

// A plan with nothing on it but what is known. The whole of it is laid once, whatever is known of it, so that what is
// drawn stands where it stood as more is found; and what is left out is left out of the value itself, for whoever draws
// it to have nothing to give away: a room not seen is not there, and a way to one is there for its first few squares.
export class PlanKnown {
  // How many squares of rock a way to a room not seen is drawn for.
  static readonly shown = 2;
  static of(plan: FloorPlan, known: Known): FloorPlan {
    const rooms = plan.rooms.filter(r => known.rooms.has(r.id)), leaving = plan.leaving
      .filter(l => known.rooms.has(l.room) && known.leaving.has(l.id));
    const drawn = plan.ways.filter(w => known.ways.has(w.id)).flatMap(w => known.stopped?.has(w.id)
      ? this.ends(plan, w, known.rooms) : this.way(plan, w, known.rooms) ?? []);
    const over = new Map<number, number>();
    for (const w of drawn) { for (const s of w.squares) { over.set(s, (over.get(s) ?? 0) + 1); } }
    const ways = drawn.map(w => ({ ...w, over: w.over.filter(s => over.get(s)! > 1) }));
    const on = new Set([...rooms.flatMap(r => r.squares), ...over.keys()]), ids = new Map(ways.map(w => [w.id, w]));
    // While a way that is known of goes on to a room that is not, the land where that is cannot be drawn.
    const seen = plan.shapes && ways.some(w => w.open !== undefined) ? leaving.filter(l => l.goes === 'out')
      .map(({ at: [x, y, w, h], side }) => ({ at: [x + w / 2, y + h / 2] as const, side })) : undefined;
    return { ...plan, rooms, ways, leaving,
      doors: plan.doors.filter(d => !known.stopped?.has(d.way) && ids.get(d.way)?.squares.includes(d.square)),
      fixtures: plan.fixtures.filter(f => (f.room === undefined ? !seen || seen.some(out => this.out(f.at, out))
        : known.rooms.has(f.room))
        && (f.of === undefined || !known.things || known.things.has(f.of))),
      floor: plan.floor.map((lying, s) => on.has(s) ? lying : ''),
      ...plan.shapes && { shapes: { ...this.shapes(plan.shapes, plan.rooms, known.rooms),
        ...seen && { seen, tiers: [] } } } };
  }
  // How far to a side the wall of a room goes, from a square of it.
  private static wall({ width, shapes }: FloorPlan, { outline }: FloorPlan['rooms'][number],
    { from, open }: { from: number; open: Side }): number {
    let [x, y] = [from % width + 0.5, Math.floor(from / width) + 0.5];
    for (let i = 0; i < 40
      && PlanWalls.holds(outline, x, y); i++) { x += Ground.dx[open] / 4; y += Ground.dy[open] / 4; }
    return x * Ground.dx[open] + y * Ground.dy[open] + (shapes?.thick ?? 0.34);
  }
  private static past([x, y]: Point, side: Side, edge: number): number {
    return x * Ground.dx[side] + y * Ground.dy[side] - edge;
  }
  // What of a shape is no farther to a side than an edge.
  private static cut(line: readonly Point[], side: Side, edge: number): Point[] {
    return line.flatMap((p, i) => {
      const from = line[(i + line.length - 1) % line.length]!;
      const [a, b] = [this.past(from, side, edge), this.past(p, side, edge)], t = a / (a - b);
      const crossed: Point[] = a * b < 0 ? [[from[0] + (p[0] - from[0]) * t, from[1] + (p[1] - from[1]) * t]] : [];
      return b <= 0 ? [...crossed, p] : crossed;
    });
  }
  // How far the land is seen out of a door, in squares.
  static readonly land = 6;
  private static out([x, y, w, h]: Box, { at, side }: { at: Point; side: Side }): boolean {
    const [u, v] = [x + w / 2 - at[0], y + h / 2 - at[1]];
    return u * Ground.dx[side] + v * Ground.dy[side] > 0 && Math.hypot(u, v) < this.land;
  }
  private static within({ outline, hole }: FloorPlan['rooms'][number], at: Point): boolean {
    return PlanWalls.holds(outline, ...at) && !(hole && PlanWalls.holds(hole, ...at));
  }
  // Of a building told as a record, what lies in rooms that are known, or in none; and the holes in its walls that are
  // by one.
  private static shapes(shapes: PlanShapes, all: FloorPlan['rooms'], known: ReadonlySet<string>): PlanShapes {
    const seen = all.filter(r => known.has(r.id)), { breaches } = shapes;
    return { ...shapes, ...shapes.windows && { windows: shapes.windows.filter(w => known.has(w.room)) },
      marks: shapes.marks.filter(({ at }) => {
      const middle: Point = [at.reduce((n, p) => n + p[0], 0) / at.length,
        at.reduce((n, p) => n + p[1], 0) / at.length];
      const of = all.filter(r => [middle, ...at].some(p => this.within(r, p)));
      return !of.length || of.some(r => known.has(r.id));
    }), ...breaches && { breaches: breaches.filter(line => line.some(p => seen.some(r => this.within(r, p)))) } };
  }
  // What is left of a way that nobody can go along: a square of it out of each of its rooms, and rock between; nothing,
  // where it was too short for that. One to a room not seen is as it was, but comes to rock.
  private static ends(plan: FloorPlan, way: PlanWay, rooms: ReadonlySet<string>): PlanWay[] {
    if (!rooms.has(way.a) || !rooms.has(way.b)) {
      const part = this.way(plan, way, rooms);
      return part ? [{ ...part, stopped: true }] : [];
    }
    return way.squares.length < 5 ? [] : [way.squares, [...way.squares].reverse()]
      .map(squares => ({ ...way, squares: squares.slice(0, 2), over: [], stopped: true }));
  }
  private static way(plan: FloorPlan, way: PlanWay, rooms: ReadonlySet<string>): PlanWay | undefined {
    const [a, b] = [rooms.has(way.a), rooms.has(way.b)];
    if (a && b) { return way; }
    if (!a && !b) { return undefined; }
    const from = a ? way.squares : [...way.squares].reverse();
    // Straight out of its room, and never as far as the wall of the room that is not known.
    const on = new Ground(plan.width, plan.height), open: Side = on.side(from[0]!, from[1]!);
    const most = Math.max(1, Math.min(this.shown, from.length - 3)), turned = from.findIndex((s, i) => i > 0
      && on.side(from[i - 1]!, s) !== open);
    const squares = from.slice(0, 1 + (turned < 0 ? most : Math.min(most, turned - 1)));
    // Of a way that is told by where it goes through the walls, as much as that.
    const mouth = way.mouth && { mouth: way.mouth.map(line => this.cut(line, open,
      this.wall(plan, plan.rooms.find(r => r.id === (a ? way.a : way.b))!,
        { from: from[0]!, open }))).filter(line => line.length > 2) };
    return { ...way, squares, over: way.over.filter(s => squares.includes(s)), open, ...mouth };
  }
}
