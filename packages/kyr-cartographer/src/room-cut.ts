import type { Point } from './plan-types';
import { PlanWalls } from './plan-walls';

type Cut = { hole?: readonly Point[]; piers?: readonly (readonly Point[])[];
  wells?: readonly (readonly Point[])[] };

// What of a room's outline is no floor of it: what is cut out of the middle of it, what stands in it like a wall,
// and where its floor stops short.
export class RoomCut {
  static of({ hole, piers = [], wells = [] }: Cut): readonly (readonly Point[])[] {
    return [...hole ? [hole] : [], ...piers, ...wells];
  }
  static holds(room: Cut & { outline: readonly Point[] }, x: number, y: number): boolean {
    return PlanWalls.holds(room.outline, x, y) && !this.of(room).some(line => PlanWalls.holds(line, x, y));
  }
}
