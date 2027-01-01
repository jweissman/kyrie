import { PlanBounds } from './plan-bounds';
import type { FloorPlan, Point } from './plan-types';
import { PlanWalls } from './plan-walls';
import { RoomCut } from './room-cut';
import { Sheet } from './relief/sheet';
import { Walked, type WalkedWay } from './walked';

// That the drawing of a floor is true (DR-668): what can be walked on it, found by walking the floor as it is painted
// and by nothing else, against the ways the floor has. Each way it has is open in the drawing, from the one room to the
// other; and nothing else is. What is left of one that is stopped is asked only to come to no other room.
export class PlanWalked {
  // How many points of the drawing to a square: enough that the least wall there is has a point in it.
  private static readonly unit = 8;
  static wrong(plan: FloorPlan): string[] {
    const { unit } = this, [x, y, w, h] = PlanBounds.of(plan);
    const from = { left: x - 1, top: y - 1, across: w + 2, down: h + 2 };
    const sheet = new Sheet(plan, unit, from), { at } = sheet.open, ground = new Uint8Array(at.length);
    for (let s = 0; s < ground.length; s++) { if (at[s]! > 0.5) { ground[s] = 1; } }
    // Nothing goes off the one side of the picture and on to it again at the other.
    for (let s = 0; s < ground.length; s += sheet.wide) { ground[s] = 0; ground[s + sheet.wide - 1] = 0; }
    const over = [...new Set(plan.ways.flatMap(v => v.over))]
      .map((s): Point => [s % plan.width, Math.floor(s / plan.width)]);
    const known = new Set(plan.rooms.map(r => r.id));
    const ways: WalkedWay[] = [
      ...plan.ways.filter(v => !v.stopped).map(v => ({ id: v.id, joins: [v.a, v.b].filter(id => known.has(id)) })),
      ...plan.leaving.filter(l => !l.inside).map(l => ({ id: l.id, joins: [l.room] }))];
    const rooms = plan.rooms.map(r => ({ id: r.id,
      shapes: [...plan.shapes ? [] : r.squares.map(s => this.square(plan, s)), PlanWalls.line(r)],
      cut: RoomCut.of(r) }));
    const yards = (plan.shapes?.yards ?? []).map(({ outline }, i) => ({ id: `yard_${i + 1}`, shapes: [outline] }));
    return Walked.wrong({ wide: sheet.wide, tall: sheet.tall, unit, left: from.left, top: from.top, ground, over,
      uneven: 3, rooms: [...rooms, ...yards] }, ways);
  }
  private static square({ width }: FloorPlan, s: number): Point[] {
    const [x, y] = [s % width, Math.floor(s / width)];
    return [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
  }
}
