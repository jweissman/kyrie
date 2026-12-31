import type { Point } from './plan-types';
import { PlanWalls } from './plan-walls';

type Cut = { hole?: readonly Point[]; piers?: readonly (readonly Point[])[] };

// What of a room's outline is no floor of it: what is cut out of the middle of it, and what stands in it like a wall.
export class RoomCut {
  static of({ hole, piers = [] }: Cut): readonly (readonly Point[])[] { return hole ? [hole, ...piers] : piers; }
  static holds(room: Cut & { outline: readonly Point[] }, x: number, y: number): boolean {
    return PlanWalls.holds(room.outline, x, y) && !this.of(room).some(line => PlanWalls.holds(line, x, y));
  }
}
