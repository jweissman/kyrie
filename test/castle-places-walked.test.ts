import { describe, expect, test } from 'bun:test';
import { PlanStops } from 'kyr-cartographer';
import type { Laid } from '../src/topology/arenas/arena-types';
import { GardenPlan } from '../src/topology/city/garden-plan';
import { GreatWard } from '../src/topology/city/great-ward';
import { GreatWardPlan } from '../src/topology/city/great-ward-plan';
import { KingsGardens } from '../src/topology/city/kings-gardens';
import { SolidPlaces } from '../web/solids/solid-places';
import type { V } from '../web/solids/solid-types';

// A great place as it is walked: how much of each floor, and how much of that is come to from where one begins.
class Walked {
  static floors(place: { kinds: readonly string[]; laid(key: string, kind: string): Laid }): Map<string, Laid> {
    return new Map(place.kinds.map(kind => [kind, place.laid('one', kind)]));
  }
  static of({ plan, stops }: Laid, from: readonly (readonly [number, number])[]): { all: number; come: number } {
    const { step, fine } = PlanStops.of(plan, stops ? { stops } : {}), wide = plan.width * fine;
    const at = from.map(([x, y]) => Math.floor(y * fine) * wide + Math.floor(x * fine)).filter(s => !step[s]);
    const seen = new Set(at);
    for (const s of seen) {
      for (const n of [s - 1, s + 1, s - wide, s + wide]) { if (step[n] === 0) { seen.add(n); } }
    }
    return { all: step.filter(s => !s).length / fine ** 2, come: seen.size / fine ** 2 };
  }
  // Whether anything stands between two places.
  static seen(name: string, from: V, to: V, near = 0): boolean {
    const { bodies } = SolidPlaces.of(name)!.solids, many = 400, far = Math.hypot(from[0] - to[0], from[1] - to[1]);
    // But for what stands within so many squares of the other end, which is itself seen.
    const last = Math.floor(many * Math.max(0, 1 - near / far));
    return !Array.from({ length: last }, (_, i) => from.map((n, k) => n + (to[k]! - n) * i / many) as unknown as V)
      .some(([x, y, z]) => bodies.some(({ lo, hi, has }, i) => x > lo[0] && x < hi[0] && y > lo[1] && y < hi[1]
        && z > lo[2] && z < hi[2] && has.call(bodies[i], x, y, z)));
  }
}

describe('a great place of the castle', () => {
  for (const [name, place, least] of [['the king\'s gardens', KingsGardens, 8000],
    ['the great ward', GreatWard, 18000]] as const) {
    test(`is as large as it is planned, and all of it is come to on foot: ${name}`, () => {
      const floors = Walked.floors(place);
      let all = 0;
      for (const { plan, stops, spawns, start, ...laid } of floors.values()) {
        const many = Walked.of({ plan, stops, spawns, start, ...laid }, [start, ...spawns.map(s => s.at)]);
        expect(many.come / many.all).toBeGreaterThan(0.99);
        all += many.all;
      }
      expect(all).toBeGreaterThan(least);
    });
  }
  test('has no more in it than it is let: the gardens and the great ward', () => {
    for (const name of ['kings-gardens', 'great-ward']) {
      expect(SolidPlaces.of(name)!.solids.order.length / 3).toBeLessThan(250_000);
    }
  });
});

describe('the walk of the gardens', () => {
  const { storey, house, aviary, gate } = GardenPlan;
  test('shows the labyrinth whole from the terrace, its heart and its far door, and the aviary past it', () => {
    for (const to of [[house[0] + 2, house[1] + 2, 4.1], [6, 108, 2.1], [60, 108, 2.1], [6, 66, 2.1],
      [aviary.at[0] - 9, aviary.at[1], 17]] as const) {
      expect([to, Walked.seen('kings-gardens', [33, 53.5, storey + 1.6], to)]).toEqual([to, true]);
    }
  });
  test('hides the heart from whoever is in the labyrinth, and shows the fountain from the lawn through the gate', () => {
    expect(Walked.seen('kings-gardens', [30, 67.5, 1.6], [house[0] + 2, house[1] + 2, 1.6])).toBe(false);
    expect(Walked.seen('kings-gardens', [112, 63, 1.6], [gate[0] + 10, 63, 3])).toBe(true);
  });
});

describe('the great ward', () => {
  test('has a dozen houses to go into, each by its door from a street, and six towers of the seven', () => {
    expect(GreatWardPlan.houses).toHaveLength(12);
    expect(Object.keys(GreatWardPlan.towers)).toHaveLength(6);
    for (const house of GreatWardPlan.houses) {
      const [x, y, w, h] = GreatWardPlan.doorway(house), [a, b] = [[2, 0], [0, 2], [-2, 0], [0, -2]][house.door]!;
      expect([house.id, GreatWardPlan.open([x + w / 2 + a!, y + h / 2 + b!])]).toEqual([house.id, true]);
    }
  });
  test('shows a tower of the city from every street that is broader than a lane', () => {
    const tops = Object.entries(GreatWardPlan.towers).map(([name, [x, y, w, h]]): V =>
      [x + w / 2, y + h / 2, GreatWardPlan.highs[name]! - 1]);
    for (const [x, y, w, h] of GreatWardPlan.streets.filter(s => Math.min(s[2], s[3]) > 3)) {
      const along = [0.1, 0.3, 0.5, 0.7, 0.9].map((t): V => w > h ? [x + w * t, y + h / 2, 1.6] : [x + w / 2, y + h * t,
        1.6]);
      expect([x, y, along.some(from => tops.some(to => Walked.seen('great-ward', from, to, 7)))]).toEqual([x, y, true]);
    }
  });
});
