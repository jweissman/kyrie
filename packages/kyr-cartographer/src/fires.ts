import type { FloorPlan, Point } from './plan-types';
import { PointedAt } from './pointed-at';
import { Brush } from './relief/brush';
import { Things } from './relief/things';

// A fire on a floor, for whoever draws its flame and its light: where the middle of its coals is, how far they go from
// that and how high they lie, in squares; and how bright it is and how far it reaches as it would be painted.
export interface Fire { name: string; kind: string; at: Point; wide: number; high: number; bright: number;
  reach: number }

export class Fires {
  static of(plan: FloorPlan): Fire[] {
    const from = { unit: 1, left: 0, top: 0 }, to = { on: new Brush(1, 1, from), lies: new Brush(1, 1, from) };
    return plan.fixtures.flatMap(f => Things.one(plan, f, to).flatMap(({ x, y, bright, reach, fire }): Fire[] =>
      fire ? [{ name: PointedAt.named(plan, f), kind: f.kind, at: [x, y], ...fire, bright, reach }] : []));
  }
}
