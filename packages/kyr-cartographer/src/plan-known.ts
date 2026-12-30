import { Ground } from './ground';
import type { FloorPlan, PlanWay, Side } from './plan-types';

// What is known of a floor: the rooms seen, and the ways and the stairs known of, each by its id. things: which of the
// things of the world's in those rooms, all of them where it is left out.
export interface Known { rooms: ReadonlySet<string>; ways: ReadonlySet<string>; leaving: ReadonlySet<string>;
  things?: ReadonlySet<string> }

// A plan with nothing on it but what is known. The whole of it is laid once, whatever is known of it, so that what is
// drawn stands where it stood as more is found; and what is left out is left out of the value itself, for whoever draws
// it to have nothing to give away: a room not seen is not there, and a way to one is there for its first few squares.
export class PlanKnown {
  // How many squares of rock a way to a room not seen is drawn for.
  static readonly shown = 2;
  static of(plan: FloorPlan, known: Known): FloorPlan {
    const rooms = plan.rooms.filter(r => known.rooms.has(r.id)), leaving = plan.leaving
      .filter(l => known.rooms.has(l.room) && known.leaving.has(l.id));
    const drawn = plan.ways.filter(w => known.ways.has(w.id)).map(w => this.way(plan, w, known.rooms))
      .filter(w => w !== undefined);
    const over = new Map<number, number>();
    for (const w of drawn) { for (const s of w.squares) { over.set(s, (over.get(s) ?? 0) + 1); } }
    const ways = drawn.map(w => ({ ...w, over: w.over.filter(s => over.get(s)! > 1) }));
    const on = new Set([...rooms.flatMap(r => r.squares), ...over.keys()]), ids = new Map(ways.map(w => [w.id, w]));
    return { ...plan, rooms, ways, leaving, doors: plan.doors.filter(d => ids.get(d.way)?.squares.includes(d.square)),
      fixtures: plan.fixtures.filter(f => known.rooms.has(f.room)
        && (f.of === undefined || !known.things || known.things.has(f.of))),
      floor: plan.floor.map((lying, s) => on.has(s) ? lying : '') };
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
    return { ...way, squares, over: way.over.filter(s => squares.includes(s)), open };
  }
}
