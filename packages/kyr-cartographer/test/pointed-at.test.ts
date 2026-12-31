import { describe, expect, it } from 'bun:test';
import { FloorPlanner, PlanKnown, PointedAt, Pointing, StructurePlan, type FloorPlan, type Pointed, type Point,
  type Structure } from '../src/index';
import { Floors } from './floors';
import { BathHouse } from './use-book';

// A hall with a pillar before a shelf at its back wall, a well in its floor, and a tree outside.
class Hall {
  private static box(x: number, y: number, w: number, h: number): Point[] {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  static readonly record: Structure = { id: 'hall', kind: 'hall', principle: 'one', land: 'forest', theme: 'dusk',
    made: 'built', size: [20, 16], wall: 1.4,
    rooms: [{ id: 'hall', name: 'the hall', was: 'plain', outline: this.box(4, 4, 12, 9), piers: [this.box(8, 6, 1, 1)],
      wells: [this.box(12, 9, 2, 2)] }], ways: [], marks: [],
    fixtures: [{ kind: 'shelf', room: 'hall', at: [8, 4, 1, 1], facing: 1 },
      { id: 'chest_of_hers', kind: 'chest', room: 'hall', at: [5, 11, 1, 1], facing: 1 },
      { kind: 'tree', at: [1, 1, 2, 2], facing: 1 }] };
  static readonly all = PointedAt.all(StructurePlan.of(this.record));
  static at(x: number, y: number): string | undefined { return Pointing.at(this.all, [x, y])?.name; }
}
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
describe('what is at a point of a drawn floor', () => {
  it('is what stands there as high as it stands, the nearer before what it hides', () => {
    // The pillar stands on one square and is seen over the one behind it, the foot of the shelf with it.
    expect([Hall.at(8.5, 6.5), Hall.at(8.5, 4.8), Hall.at(8.5, 4.2)])
      .toEqual(['hall/pier@4,2', 'hall/pier@4,2', 'hall/shelf@4,0']);
    expect([Hall.at(5.5, 11.5), Hall.at(2, 2), Hall.at(10, 8)]).toEqual(['hall/chest_of_hers', 'tree@1,1', 'hall']);
  });
  it('is nothing where the floor stops short, or where there is only rock', () => {
    expect([Hall.at(13, 10), Hall.at(19, 15)]).toEqual([undefined, undefined]);
  });
  it('says what it is and why it is there, and no word for a player', () => {
    expect(Pointing.at(Hall.all, [5.5, 11.5])).toMatchObject({ what: 'thing', kind: 'chest', room: 'hall',
      of: 'chest_of_hers', at: [5, 11, 1, 1], why: { by: 'record' } });
    const plans = [4, 5, 7].map(n => FloorPlanner.plan(Floors.asked(n), BathHouse.book));
    const why = new Set(plans.flatMap(plan => PointedAt.all(plan)).flatMap(p => p.why?.by ?? []));
    expect([...why].sort()).toEqual(['age', 'use', 'world']);
  });
});
describe('the name of a thing on a floor', () => {
  const floors = [4, 5, 7, 11];
  it('is its own, and the same when the floor is laid again', () => {
    for (const n of floors) {
      const plan = FloorPlanner.plan(Floors.asked(n), BathHouse.book), all = PointedAt.all(plan), names = Named.of(plan);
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
