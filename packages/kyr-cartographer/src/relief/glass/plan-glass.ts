import type { FloorPlan, Point, Side } from '../../plan-types';
import { Shade } from '../shade';
import { Bay } from './bay';

// Sunlight that comes in at a window. room: what it lights. at, side: the middle of its window at the foot of the wall,
// and the side of the room that is on. openings: each light of it: so far along the wall from there, so wide, and from
// so high to so high. It goes over the floor by way, for each square that it comes down the page, and comes down by
// falls; past long squares there is none of it. All in squares of the plan.
export interface GlassFall { room: string; at: Point; side: Side; openings: readonly GlassOpening[]; way: Point;
  falls: number; long: number }
export interface GlassOpening { at: number; wide: number; from: number; to: number }

// Where the light of a floor's coloured glass comes in and how it goes, for whoever lays it on and cuts it where
// somebody stands. Nothing is drawn for it.
export class PlanGlass {
  static of({ shapes }: FloorPlan): GlassFall[] {
    return (shapes?.windows ?? []).filter(w => w.stained && w.side > 1).map((window): GlassFall => {
      const { room, at, side } = window, openings = Bay.of(window, 0).openings.map(({ at: along, wide, sill, ...o }) =>
        ({ at: along, wide, from: sill, to: sill + wide * (o.round ? 1 : o.shape!.high) }));
      const high = openings.reduce((most, o) => Math.max(most, o.to), 0);
      return { room, at, side, openings, way: [Shade.aside, 1], falls: Shade.falls, long: high / Shade.falls };
    });
  }
}
