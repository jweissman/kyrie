import type { FloorPlan, Point } from './plan-types';
import { PointedAt } from './pointed-at';
import { Brush } from './relief/brush';
import { Things } from './relief/things';

// A fire on a floor, for whoever draws its flame and its light: where the middle of its coals is, how far they go from
// that and how high they lie, in squares; and how bright it is and how far it reaches as it would be painted, or how
// much brighter than it is painted already, of one whose light is on the floor for good (Lamp).
export interface Fire { name: string; kind: string; at: Point; wide: number; high: number; bright: number;
  reach: number }

export class Fires {
  // How much of a steady fire's light is its flame's, which comes and goes.
  private static readonly flickers = 0.35;
  static of(plan: FloorPlan): Fire[] {
    const from = { unit: 1, left: 0, top: 0 }, to = { on: new Brush(1, 1, from), lies: new Brush(1, 1, from) };
    return plan.fixtures.flatMap(f => Things.one(plan, f, to).filter(lamp => lamp.fire)
      .map(({ x, y, bright, reach, fire, steady }, i): Fire => ({ ...fire!, kind: f.kind, at: [x, y], reach,
        // One with several is told apart by which of them it is.
        name: `${PointedAt.named(plan, f)}${i ? `/${i}` : ''}`, bright: steady ? bright * this.flickers : bright })));
  }
}
