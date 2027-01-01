import { describe, expect, it } from 'bun:test';
import { LooseThings, PlanStops, Reach } from 'kyr-cartographer';
import { HarbourBay } from '../src/topology/city/harbour-bay';
import { PalaceCourt } from '../src/topology/city/palace-court';
import { SolidPlaces } from '../web/solids/solid-places';
import { Solids } from '../web/solids/solids';

// The places that are made of true solids: a bay of the quay, and the first court south of the great hall (DR-730).
describe('a place made of solids', () => {
  const floors = [HarbourBay, PalaceCourt].flatMap(p => p.kinds.map(kind => p.laid('one', kind)));
  it('is gone through on foot from its start to every way and stair of each floor', () => {
    const lost = floors.flatMap(({ kind, plan, start, spawns }) => {
      const reach = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 1), far = reach.from(start);
      return spawns.filter(s => !(far[reach.point(s.at)]! >= 0)).map(s => `${kind} ${s.id}`);
    });
    expect(lost).toEqual([]);
  });
  it('has the arcade come in at the north of the court, and the King\'s Street go out at its south', () => {
    const ways = floors.find(f => f.kind === 'palace-court')!.spawns;
    expect(ways.map(({ id, facing }) => [id, facing])).toEqual(expect.arrayContaining([['arcade', 1],
      ['kings_street', 3]]));
  });
  it('is drawn in fewer than a hundred thousand faces, each of corners that are there', () => {
    for (const name of SolidPlaces.names) {
      const { solids: { floats, order, casting } } = SolidPlaces.of(name)!;
      expect([name, order.length / 3 < 100_000, casting <= order.length]).toEqual([name, true, true]);
      expect(order.every(c => c < floats.length / Solids.wide) && floats.every(Number.isFinite)).toBe(true);
    }
  });
});
