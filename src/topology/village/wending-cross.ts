import type { Point, StructureMass } from 'kyr-cartographer';
import type { Laid } from '../arenas/arena-types';
import { Squares, type Rect } from '../city/squares';
import { Ward } from '../city/ward';
import { WardFloors, type WardFloor } from '../city/ward-floors';
import { WendingLaid } from './wending-laid';
import { WendingPlan, type House } from './wending-plan';

// Wending Cross as it is walked (DR-752, OR-14420): the ground with the houses that stand open on it, and what lies
// over
// that, which is the rise, the inn's chambers and the mill's loft. Of solids (web/solids).
export class WendingCross {
  private static readonly all: readonly House[] = Object.values(WendingPlan.houses);
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'wending-cross': this.floor(0, 'Wending Cross', 'West, over the bridge, the road to Pentrice.', [51.5, 40.6]),
    'wending-cross-above': this.floor(1, 'Over the village', 'The common goes on to the lime-kiln.', [85, 18]) };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static made: WardFloors | undefined;
  private static floor(floor: 0 | 1, name: string, asks: string, start: Point): WardFloor {
    const { people, things } = WendingPlan;
    return { floor, name, asks, start, theme: 'palace', own: floor ? { thing: 'the thorn', who: 'whoever looks from there' }
      : { thing: 'the broken cross', who: 'Patience, the bear' },
    stands: [...Object.entries(people).map(([id, [x, y, facing, up = 0]]) => ({ id, at: [x, y] as Point, facing, up })),
      ...Object.entries(things).map(([id, { from, facing, up = 0 }]) => ({ id: `before_${id}`, at: from, facing, up }))]
      .filter(s => s.up === floor).map(({ id, at, facing }) => ({ id, at, facing })) };
  }
  private static squares(has: (x: number, y: number) => boolean): Rect[] {
    const [wide, tall] = WendingPlan.size, out: Rect[] = [];
    for (let y = 1; y < tall - 1; y++) {
      for (let x = 1; x < wide - 1; x++) { if (has(x + 0.5, y + 0.5)) { out.push([x, y, 1, 1]); } }
    }
    return new Squares(WendingPlan.size, out).rects();
  }
  // Whether the ground is gone on at a place.
  static ground(x: number, y: number): boolean {
    const { in: within, over, climbs, parapets, walls, hedges, trees } = WendingPlan;
    if (climbs.some(c => within(c.at, x, y))) { return true; }
    const house = this.all.find(h => within(h.at, x, y));
    if (house) { return this.room(house, house.inner, [x, y]); }
    if (walls.some(([a, b, c, d]) => within([a, b, Math.max(1, c - a), Math.max(1, d - b)], x, y))) { return false; }
    if (parapets.some(p => within(p, x, y))) { return false; }
    if (Object.values(over).some(o => within(o, x, y))) { return true; }
    return WendingPlan.bank(x, y) > 0.35 && WendingPlan.risen(x, y) < 0.03
      && !hedges.some(h => WendingPlan.off(h, x, y) < 0.8) && !trees.some(([a, b]) => Math.hypot(a - x, b - y) < 0.72);
  }
  // Within a house's walls, and in its doors, if anybody goes in.
  private static room({ at: [l, t, w, h], doors = [], shut }: House, inner: readonly Rect[] = [],
    [x, y]: Point): boolean {
    const { in: within } = WendingPlan;
    return !shut && (doors.some(d => within(d, x, y)) || (within([l + 1, t + 1, w - 2, h - 2], x, y)
      && !inner.some(i => within(i, x, y))));
  }
  private static above(x: number, y: number): boolean {
    const { in: within, climbs, trees } = WendingPlan;
    if (climbs.some(c => within(c.at, x, y))) { return true; }
    const house = this.all.find(h => h.floors === 2 && within(h.at, x, y));
    return house ? this.room({ ...house, doors: [] }, house.above, [x, y])
      : WendingPlan.risen(x, y) > 0.995 && !trees.some(([a, b]) => Math.hypot(a - x, b - y) < 0.72);
  }
  private static ward(): WardFloors {
    const ward = new Ward(WendingPlan.size, { 0: 'paving' }, WendingPlan.up);
    ward.level(0, ['village', 'the village'], this.squares(this.ground.bind(this)))
      .level(1, ['above', 'over the village'], this.squares(this.above.bind(this)));
    for (const { id, at, up } of WendingPlan.climbs) { ward.stair(id, 1, at, (up + 2) % 4 as 0 | 1 | 2 | 3); }
    for (const [id, { stair }] of Object.entries<House>(WendingPlan.houses)) {
      if (stair) { ward.stair(`${id}_stair`, 1, stair.at, (stair.up + 2) % 4 as 0 | 1 | 2 | 3); }
    }
    ward.lays(0, ...WendingLaid.ground).lays(1, ...WendingLaid.above);
    ward.end(0, [1, 44, 1, 4], 'west_lane').end(0, [98, 60, 1, 4], 'east_road').end(1, [98, 7, 1, 2], 'common');
    return new WardFloors({ ...ward.record({ id: 'wending-cross', principle: 'three ways about a green', land: 'under',
      theme: 'palace' }), masses: [] }, this.floors);
  }
  // What may have to be opened for whoever is behind it or in it.
  private static over(): StructureMass[] {
    return Object.entries<House>(WendingPlan.houses).map(([id, { at, floors }]) =>
      ({ id, outline: Ward.box(at), from: 0,
      to: floors * WendingPlan.up + 2, roof: 'flat', stuff: 'timber' }));
  }
  static laid(key: string, kind: string): Laid {
    const laid = (this.made ??= this.ward()).laid(key, kind), { storeyed } = laid, above = kind === this.kinds[1];
    return { ...laid, ...!above && { parts: WendingPlan.parts },
      storeyed: { ...storeyed!, solids: { of: 'wending-cross', at: [0, 0], across: above ? 52 : 34,
        seen: [-16, -18, 132, 112], over: this.over(), opens: 6 } } };
  }
}
