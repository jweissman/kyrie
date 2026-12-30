import type { Box, FloorPlan, Point, Side } from './plan-types';

// A plan turned a quarter round, as one turns a sheet in the hand: the same plan in all else, for a page that is taller
// than it is wide where the plan is wider than it is tall.
export class PlanTurn {
  static of(plan: FloorPlan): FloorPlan {
    const { width: w, height: h } = plan;
    const square = (s: number) => (s % w) * h + h - 1 - Math.floor(s / w), side = (d: Side) => (d + 1) % 4 as Side;
    const box = ([x, y, a, b]: Box): Box => [h - y - b, x, b, a], all = (of: readonly number[]) => of.map(square);
    const floor = [...plan.floor];
    for (const [s, lying] of plan.floor.entries()) { floor[square(s)] = lying; }
    return { width: h, height: w, made: plan.made, floor,
      rooms: plan.rooms.map(r => ({ ...r, at: box(r.at), squares: all(r.squares), head: side(r.head),
        outline: r.outline.map(([x, y]): Point => [Math.round((h - y) * 100) / 100, x]) })),
      ways: plan.ways.map(way => ({ ...way, squares: all(way.squares), over: all(way.over) })),
      doors: plan.doors.map(d => ({ ...d, square: square(d.square), side: side(d.side) })),
      leaving: plan.leaving.map(l => ({ ...l, at: box(l.at), side: side(l.side) })),
      fixtures: plan.fixtures.map(f => ({ ...f, at: box(f.at), facing: side(f.facing) })) };
  }
}
