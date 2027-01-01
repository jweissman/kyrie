import { describe, expect, it } from 'bun:test';
import { Overhead, PlanChecks, PlanStops, PlanWalked, Reach, StoreysStand, StructurePlan, StructureWalked,
  type FloorPlan, type Point, type Structure } from 'kyr-cartographer';
import { Gatehouse } from '../src/topology/arenas/gatehouse';

// The castle's gatehouse, which is a bridge over the way in (DR-693, OR-14183).
describe('the gatehouse', () => {
  const keys = Array.from({ length: 100 }, (_, i) => `gate ${i}`), records = keys.map(key => Gatehouse.record(key));
  const laid = new Map<string, FloorPlan>();
  const plan = (record: Structure, floor: number): FloorPlan => {
    const name = `${records.indexOf(record)} ${floor}`, own = laid.get(name) ?? StructurePlan.of(record, { floor });
    laid.set(name, own);
    return own;
  };
  const middle = ({ rooms }: Structure, id: string): Point => {
    const { outline } = rooms.find(r => r.id === id)!, n = outline.length;
    return [0, 1].map(i => outline.reduce((sum, p) => sum + p[i as 0], 0) / n) as [number, number];
  };
  it('is true on each of its three floors, and each rests on that under it, of every one of a hundred', () => {
    for (const [i, record] of records.entries()) {
      const wrong = [-1, 0, 1].flatMap(floor => {
        const own = plan(record, floor);
        // As it is painted it is walked too, of one in eight, which takes the longest.
        return [...PlanChecks.wrong(own), ...i % 8 ? [] : PlanWalked.wrong(own)];
      });
      expect([keys[i], ...StructureWalked.wrong(record), ...StoreysStand.wrong(record), ...wrong]).toEqual([keys[i]!]);
    }
  }, 60000);
  it('has every stair at the same spot of both floors', () => {
    for (const record of records) {
      const floors = [-1, 0, 1].map(floor => plan(record, floor).leaving.filter(l => l.by === 'stair'));
      for (const [lower, upper] of [[floors[0]!, floors[1]!], [floors[1]!, floors[2]!]] as const) {
        const ups = lower.filter(l => l.goes === 'up').map(l => [l.id, ...l.at]).sort();
        expect(ups).toEqual(upper.filter(l => l.goes === 'down').map(l => [l.id, ...l.at]).sort());
        expect(ups.length).toBe(2);
      }
    }
  }, 30000);
  it('has its road gone along under the bridge, and the bridge gone over, round all the court and back', () => {
    for (const record of records.slice(0, 12)) {
      const [ground, upper] = [0, 1].map(floor => new Reach(PlanStops.of(plan(record, floor)), 2)) as [Reach, Reach];
      const [road, court, bridge, walk] = ['road', 'court', 'winch_room', 'wall_walk'].map(id => middle(record, id)) as
        [Point, Point, Point, Point];
      expect(ground.from(court)[ground.point(road)]).toBeGreaterThan(0);
      // The middle of the court is open to whoever looks down from the walk, and nobody steps off into it.
      const one = new Reach(PlanStops.of(plan(record, 1)), 1), far = one.from(bridge), [x, y] = walk;
      expect([far[one.point([x, 10.5])]! > 0, far[one.point([x, y])]! > 0]).toEqual([true, false]);
      expect(upper.fits.some(fit => fit === 1)).toBe(true);
      // The bridge, and the arch at the way to the hall.
      expect(Overhead.of(plan(record, 0)).length).toBe(2);
    }
  }, 30000);
});
