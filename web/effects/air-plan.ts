import type { City, CityQuarter, Line } from '../../packages/kyr-cartographer/src/city/city-types';
import { Air, type AirTold, type Bank, type Falls, type Flake, type Smokes } from './air';
import type { Point } from './effect-types';

// The air of a city from its plan (DR-713), which says what smokes and how much of each thing a quarter's air has; and
// nothing is made up here but where each flake is. Fog lies along the water, and round the feet of what is tall.
export class AirPlan {
  // How far apart banks are along water, in squares, and how wide each is to that; how tall a thing is to have fog about
  // its feet; and how much fog there is on water where no quarter says.
  private static readonly fog = { apart: 2.6, wide: 3.4, tall: 12, water: 0.55 } as const;
  // How many of each there are to a hundred squares of floor, where a quarter has the whole of it; and how many at most.
  private static readonly each: Readonly<Record<Flake, number>> = { ash: 22, sparks: 5, leaves: 14 };
  private static readonly most = 1500;
  static of({ quarters, buildings, water }: Pick<City, 'quarters' | 'buildings' | 'water'>): AirTold {
    const by = new Map(quarters.map(q => [q.id, q]));
    const smokes = buildings.flatMap(({ quarter, chimneys }) => chimneys.filter(c => c.smokes).map(({ at, high }): Smokes =>
      ({ at, high, much: 0.45 + 0.55 * (by.get(quarter)?.air.smoke ?? 0.5), fires: by.get(quarter)?.air.sparks ?? 0 })));
    const feet = buildings.flatMap(({ quarter, masses }) => masses
      .filter(m => m.foot === 0 && m.high + m.rise >= AirPlan.fog.tall && by.get(quarter)?.air.fog)
      .map((m): Bank => AirPlan.foot(m.outline, by.get(quarter)!.air.fog!)));
    return { smokes, banks: [...water.flatMap(w => AirPlan.along(w.outline, quarters)), ...feet],
      falls: quarters.flatMap(q => AirPlan.falls(q)) };
  }
  private static box(outline: Line): readonly [number, number, number, number] {
    const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
    return [xs, ys].flatMap(all => [all.reduce((a, b) => Math.min(a, b)), all.reduce((a, b) => Math.max(a, b))]) as
      unknown as [number, number, number, number];
  }
  private static foot(outline: Line, much: number): Bank {
    const [l, r, t, b] = AirPlan.box(outline);
    return { at: [(l + r) / 2, b], wide: (r - l) * 0.5 + 2.4, flat: 0.5, much: much * 0.9 };
  }
  // Banks on a net over the water, each put a little aside, where the water is.
  private static along(outline: Line, quarters: readonly CityQuarter[]): Bank[] {
    const { apart, wide, water } = AirPlan.fog, [l, r, t, b] = AirPlan.box(outline), out: Bank[] = [];
    let n = 0;
    for (let y = t; y <= b; y += apart) {
      for (let x = l; x <= r; x += apart) {
        const at: Point = [x + (Air.own(++n, 11) - 0.5) * apart, y + (Air.own(n, 12) - 0.5) * apart];
        if (!AirPlan.within(outline, at)) { continue; }
        const much = quarters.find(q => AirPlan.within(q.outline, at))?.air.fog ?? water;
        if (much) { out.push({ at, wide: wide * (0.8 + 0.5 * Air.own(n, 13)), flat: 0.62, much }); }
      }
    }
    return out;
  }
  private static falls({ outline, air }: CityQuarter): Falls[] {
    const [l, r, t, b] = AirPlan.box(outline), area = (r - l) * (b - t);
    return (['ash', 'sparks', 'leaves'] as const).flatMap((of, k) => {
      const much = air[of] ?? 0, many = Math.min(AirPlan.most, Math.round(area / 100 * AirPlan.each[of] * much));
      return Array.from({ length: many }, (_, i): Falls => ({ of, much: 0.5 + 0.5 * much,
        at: [l + Air.own(i, 20 + k) * (r - l), t + Air.own(i, 30 + k) * (b - t)] })).filter(f => AirPlan.within(outline, f.at));
    });
  }
  static within(outline: Line, [x, y]: Point): boolean {
    let inside = false;
    for (const [i, [x1, y1]] of outline.entries()) {
      const [x2, y2] = outline[(i + 1) % outline.length]!;
      if (y1 > y !== y2 > y && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) { inside = !inside; }
    }
    return inside;
  }
}
