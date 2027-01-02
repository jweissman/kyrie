import { describe, expect, it } from 'bun:test';
import { LooseThings, PlanStops, Reach } from 'kyr-cartographer';
import { GroveCorner } from '../src/topology/city/grove-corner';
import { HarbourBay } from '../src/topology/city/harbour-bay';
import { KingsCourt } from '../src/topology/city/kings-court';
import { PalaceCourt } from '../src/topology/city/palace-court';
import { WendingCross } from '../src/topology/village/wending-cross';
import { SolidPlaces } from '../web/solids/solid-places';
import { Solids } from '../web/solids/solids';

// The places that are made of true solids: a bay of the quay, and the first court south of the great hall (DR-730).
describe('a place made of solids', () => {
  const floors = [HarbourBay, PalaceCourt, KingsCourt, GroveCorner, WendingCross].flatMap(p => p.kinds.map(kind => p.laid('one', kind)));
  // The chambers of the inn and the loft of the mill are come to by their own stairs alone, and not from the rise.
  const apart: readonly string[] = ['sheaf_stair', 'mill_stair'];
  it('is gone through on foot from its start to every way, stair and standing place of each floor', () => {
    const lost = floors.flatMap(({ kind, plan, start, spawns, stands = [] }) => {
      const reach = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 1), far = reach.from(start,
        ...kind === 'wending-cross-above' ? spawns.filter(s => apart.includes(s.id)).map(s => s.at) : []);
      return [...spawns, ...stands].filter(s => !(far[reach.point(s.at)]! >= 0)).map(s => `${kind} ${s.id}`);
    });
    expect(lost).toEqual([]);
  });
  it('has the city\'s own passages for its ways', () => {
    const ways = floors.flatMap(({ kind, spawns }) => spawns.map(({ id, facing }) => `${kind} ${id} ${facing}`));
    expect(ways).toEqual(expect.arrayContaining(['palace-court to_fortress 1', 'palace-court house_front 3',
      'harbour-bay quay_draper 0', 'harbour-bay salt_in 1', 'harbour-bay-gallery row_quay 2']));
  });
  // A great place, which is drawn by its blocks and never all of it at once (DR-753), may have more; as the
  // quay is, since its wall goes on past both its ends and no view has more than two thirds of it.
  const most: Readonly<Record<string, number>> = { 'wending-cross': 260_000, 'forest-road': 260_000,
    'quay-bay': 160_000 };
  it('is drawn in fewer than a hundred thousand faces, or as many as a great place may have, each of corners that are there', () => {
    for (const name of SolidPlaces.names) {
      const { day, days, airy, solids: { floats, order, casting } } = SolidPlaces.of(name)!;
      expect([name, SolidPlaces.light(name), SolidPlaces.leafy(name)])
        .toEqual([name, days ? 'days' : day ? 'sun' : 'lamp', !!airy]);
      expect([name, order.length / 3 < (most[name] ?? 100_000), casting <= order.length]).toEqual([name, true, true]);
      expect(order.every(c => c < floats.length / Solids.wide) && floats.every(Number.isFinite)).toBe(true);
    }
  }, 20_000);
});
