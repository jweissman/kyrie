import { describe, expect, it } from 'bun:test';
import { LooseThings, PlanStops, Reach } from 'kyr-cartographer';
import { GroveCorner } from '../src/topology/city/grove-corner';
import { HarbourBay } from '../src/topology/city/harbour-bay';
import { KingsCourt } from '../src/topology/city/kings-court';
import { PalaceCourt } from '../src/topology/city/palace-court';
import { SolidPlaces } from '../web/solids/solid-places';
import { Solids } from '../web/solids/solids';

// The places that are made of true solids: a bay of the quay, and the first court south of the great hall (DR-730).
describe('a place made of solids', () => {
  const floors = [HarbourBay, PalaceCourt, KingsCourt, GroveCorner].flatMap(p => p.kinds.map(kind => p.laid('one', kind)));
  it('is gone through on foot from its start to every way, stair and standing place of each floor', () => {
    const lost = floors.flatMap(({ kind, plan, start, spawns, stands = [] }) => {
      const reach = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 1), far = reach.from(start);
      return [...spawns, ...stands].filter(s => !(far[reach.point(s.at)]! >= 0)).map(s => `${kind} ${s.id}`);
    });
    expect(lost).toEqual([]);
  });
  it('has the city\'s own passages for its ways', () => {
    const ways = floors.flatMap(({ kind, spawns }) => spawns.map(({ id, facing }) => `${kind} ${id} ${facing}`));
    expect(ways).toEqual(expect.arrayContaining(['palace-court to_fortress 1', 'palace-court house_front 3',
      'harbour-bay quay_draper 0', 'harbour-bay salt_in 1', 'harbour-bay-gallery row_quay 2']));
  });
  it('is drawn in fewer than a hundred thousand faces, each of corners that are there', () => {
    for (const name of SolidPlaces.names) {
      const { solids: { floats, order, casting } } = SolidPlaces.of(name)!;
      expect([name, order.length / 3 < 100_000, casting <= order.length]).toEqual([name, true, true]);
      expect(order.every(c => c < floats.length / Solids.wide) && floats.every(Number.isFinite)).toBe(true);
    }
  });
});
