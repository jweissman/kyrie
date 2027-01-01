import { Ground, Reach, PlanStops, type FloorPlan, type PlanLeaving, type Point, type Side } from 'kyr-cartographer';
import type { Laid, Spawn } from './arena-types';
import type { WayTo } from './arena-links';

// Any floor there is a plan of, as a place to walk and fight in: the one bridge from the game's floors (FloorPlans) to
// the arenas. It is come into by its first stair up, or by whatever it is left by first; and each way off it is a way
// in as well. Nothing of the world is told here, but where its rooms and ways are.
export class FloorGround {
  // to: where each way off it leads, by its name; one that is not told leads nowhere, and is shut.
  static of(plan: FloorPlan, told: Pick<Laid, 'key' | 'kind' | 'name' | 'asks' | 'from'>,
    to: Readonly<Partial<Record<string, WayTo>>> = {}): Laid {
    const leaving = plan.leaving.map(l => to[l.id] ? l : { ...l, shut: 'barred' as const });
    const laid = { ...plan, leaving }, reach = new Reach(PlanStops.of(laid), 1);
    const spawns = leaving.map(l => this.way(laid, l, reach, to[l.id]));
    const start = spawns[Math.max(0, leaving.findIndex(l => l.goes === 'up'))]?.at ?? this.room(laid, reach);
    return { ...told, plan: laid, spawns, start };
  }
  private static way(plan: FloorPlan, l: PlanLeaving, reach: Reach, to?: WayTo): Spawn {
    const [x, y, w, h] = l.at, middle: Point = [x + w / 2, y + h / 2], back = (l.side + 2) % 4 as Side;
    const open = this.places(plan, l.room, reach), off = this.off(l, middle), clear = reach.fits[reach.point(off)];
    const at = l.inside ? this.nearest(open, middle, 1.2) : clear ? off : this.nearest(open, off);
    return { id: l.id, at,
      facing: l.inside ? 1 : back, through: l.at, ...to ? { to } : { shut: 'barred' } };
  }
  // A pace clear of the foot of a stair, in the line of it.
  private static off({ at: [, , w, h], side }: PlanLeaving, [x, y]: Point): Point {
    const far = (side % 2 ? h : w) / 2 + 1;
    return [x - Ground.dx[side] * far, y - Ground.dy[side] * far];
  }
  // Where somebody stands who has just come in there: the nearest place in the room to that, and so far off it.
  private static nearest(all: readonly Point[], [x, y]: Point, least = 0): Point {
    const open = all.map(at => ({ at, far: Math.hypot(at[0] - x, at[1] - y) })), off = open.filter(o => o.far >= least);
    return (off.length ? off : open).reduce((a, b) => b.far < a.far ? b : a, open[0] ?? { at: [x, y], far: 0 }).at;
  }
  private static places(plan: FloorPlan, room: string, reach: Reach): Point[] {
    return plan.rooms.find(r => r.id === room)!.squares
      .map((s): Point => [s % plan.width + 0.5, Math.floor(s / plan.width) + 0.5]).filter(at =>
        reach.fits[reach.point(at)]);
  }
  private static room(plan: FloorPlan, reach: Reach): Point {
    return plan.rooms.flatMap(r => this.places(plan, r.id, reach))[0] ?? [0, 0];
  }
}
