import { describe, expect, it } from 'bun:test';
import { FloorPlanner, PlanKnown, PointedAt, type FloorPlan, type Pointed } from 'kyr-cartographer';
import { Floors } from '../packages/kyr-cartographer/test/floors';
import { BathHouse } from '../packages/kyr-cartographer/test/use-book';

// The names of what stands in the rooms of a floor, each with how it looks and why it was set there.
class Named {
  static of(plan: FloorPlan, rooms?: ReadonlySet<string>): Map<string, string> {
    return new Map(PointedAt.all(plan).filter(p => p.what === 'thing' && (!rooms || rooms.has(p.room!)))
      .map(p => [p.name, `${p.kind} ${p.of} ${this.shape(p, plan)} ${JSON.stringify(p.why)}`]));
  }
  // The outline as it is told from the corner that stays.
  private static shape({ outline }: Pointed, { from: [left, top] }: FloorPlan): string {
    return outline.map(([x, y]) => `${(x - left).toFixed(2)},${(y - top).toFixed(2)}`).join(' ');
  }
}
describe('the name of a thing on a floor', () => {
  const floors = [4, 5, 7, 11];
  it('is told with why it is there: for the use of its room, by the age of the place, or as a thing of the world', () => {
    const plans = floors.map(n => FloorPlanner.plan(Floors.asked(n), BathHouse.book));
    const why = new Set(plans.flatMap(plan => PointedAt.all(plan)).flatMap(p => p.why?.by ?? []));
    expect([...why].sort()).toEqual(['age', 'use', 'world']);
  });
  it('is its own, and the same when the floor is laid again', () => {
    for (const n of floors) {
      const plan = FloorPlanner.plan(Floors.asked(n), BathHouse.book), all = PointedAt.all(plan);
      const names = Named.of(plan);
      expect(new Set(all.map(p => p.name)).size).toBe(all.length);
      expect(names.size).toBeGreaterThan(3);
      expect(Named.of(FloorPlanner.plan(Floors.asked(n), BathHouse.book))).toEqual(names);
    }
  });
  it('is the same while less of the floor is known, and when rooms and ways are added to it', () => {
    for (const n of floors) {
      const [was, now] = Floors.kept(n, 2), all = [...Named.of(now)];
      const rooms = new Set(now.rooms.slice(0, 2).map(r => r.id)), had = new Set(was.rooms.map(r => r.id));
      const known = PlanKnown.of(now, { rooms, ways: new Set(now.ways.map(w => w.id)), leaving: new Set() });
      expect(Named.of(known)).toEqual(new Map(all.filter(([name]) => rooms.has(name.split('/')[0]!))));
      // A thing may be gone where a way was cut since; none that is left has another name, or stands otherwise.
      const before = Named.of(was), left = all.filter(([name]) => had.has(name.split('/')[0]!));
      expect(left.length).toBeGreaterThan(2);
      for (const [name, told] of left) { expect([name, before.get(name)]).toEqual([name, told]); }
    }
  });
});
