import type { Rect } from './squares';
import { BasinGoods } from './basin-goods';
import { Houses } from './houses';
import type { WardSite } from './ward-site';

// A market stepped down to the water: a canal widens into a basin, and north of that the market goes up in three
// floors, each of which looks over the one before it on to the basin; the lowest goes over the
// basin's far side on three arches. South of it all is low.
export class MarketBasin {
  static readonly principle = 'a market on three floors, stepped down to a basin';
  static suits({ cell: { water, levels, use } }: WardSite): number {
    return !water?.narrow || water.sides.includes(3) || levels.length < 4 ? 0
      : ['market', 'quays'].includes(use) ? 2 : 1;
  }
  static lay(site: WardSite): void {
    this.water(site); this.street(site); this.floors(site); this.behind(site); this.south(site);
    new BasinGoods(site).lay();
  }
  private static readonly basin: Rect = [17, 28, 30, 12];
  // Water is led to the basin from every side that it comes by.
  private static water(site: WardSite): void {
    const wet = (site.cell.water?.sides ?? []), reach: Record<number, Rect> = { 0: [47, 31, 17, 9], 1: [28, 40, 10, 24],
      2: [0, 31, 17, 9], 3: [28, 0, 10, 31] };
    site.level(-1, [this.basin, ...wet.map(s => reach[s]!), ...wet.includes(1) ? [[38, 46, 6, 2] as const] : []]);
    site.mark(-1, [19, 30, 26, 8], { lies: 'water' });
    const deep: Record<number, Rect> = { 0: [45, 33, 19, 5], 1: [30, 38, 6, 26], 2: [0, 33, 19, 5], 3: [30, 0, 6, 33] };
    for (const s of wet) { site.mark(-1, deep[s]!, { lies: 'water' }); }
    // One landing stage is gone over from quay to quay.
    site.mark(-1, [24, 30, 3, 8], { lies: 'planks' });
    if (wet.includes(1)) { site.mark(-1, [30, 52, 6, 2], { lies: 'planks' }); }
    if (wet.includes(2)) { site.mark(-1, [7, 33, 2, 5], { lies: 'planks' }); }
  }
  private static street(site: WardSite): void {
    const south = site.cell.water?.sides.includes(1), lanes = site.edges[1]!.through.filter(t => t.kind !== 'water')
      .map((t): Rect => [Math.round(t.at - t.wide / 2), 46, Math.round(t.wide), 18]);
    const from = site.over(2, 0) ? 0 : 6, to = site.over(0, 0) ? 64 : 55;
    site.level(0, [[from, 40, to - from, 6], [47, 31, 8, 9], [42, 38, 5, 2], [15, 46, 13, 18], [39, 46, 11, 2],
      ...lanes],
      [this.basin, ...south ? [[28, 46, 11, 18] as const] : []]);
    if (south) { site.arch(0, [28, 40, 10, 6], 0).stair('channel_stair', 0, [39, 46, 5, 2], 2); }
    site.stair('basin_stair', 0, [42, 38, 5, 2], 2);
    site.mark(0, [from, 41, to - from, 4], { lies: 'slabs' });
  }
  private static floors(site: WardSite): void {
    site.level(1, [[0, 28, 64, 3], [19, 25, 26, 3], [16, 18, 3, 10], [45, 18, 3, 10], [50, 31, 3, 7]]);
    site.level(2, [[0, 12, 64, 6], [20, 18, 24, 7], [16, 18, 2, 6], [46, 18, 2, 6]]);
    for (const x of [17, 27, 37]) { site.arch(1, [x, 28, 10, 3], 0); }
    site.stair('market_stair', 1, [50, 33, 3, 5], 1);
    site.stair('west_stair', 2, [16, 18, 2, 5], 1).stair('east_stair', 2, [46, 18, 2, 5], 1);
    site.mark(2, [20, 18, 24, 7], { lies: 'slabs' }).mark(1, [20, 25, 24, 6], { lies: 'slabs' });
    // The merchants face the basin. Leave the middle of the terrace clear between the two flights.
    site.thing('silkstall', 2, [21, 20, 3, 2]).thing('spicestall', 2, [40, 20, 3, 2]);
    site.thing('counter', 2, [26, 21, 2, 1]).thing('balance', 2, [36, 21, 2, 1]);
    site.thing('foldingbench', 2, [30, 17, 2, 1]);
    for (const x of [22, 41]) { site.thing('handcart', 1, [x, 26]); }
    for (const x of [14, 50]) { site.thing('brazier', 2, [x, 17]); }
    for (const x of [18, 45]) { site.thing('brazier', 1, [x, 30]); }
  }
  // What is tall is all behind the highest of them: under a castle's wall where there is one, or else against the next
  // ward's.
  private static behind(site: WardSite): void {
    const high = 5.6 - site.cell.ground;
    if (site.edges[3]!.great) {
      site.mass([0, 0, 64, 4], [0, high]);
      for (const x of [7, 29, 51]) { site.mass([x, 0, 6, 6], [0, high + 0.7], { roof: 'spire', cover: 'slate' }); }
      for (const [x, w] of [[0, 7], [13, 16], [35, 16], [57, 7]] as const) { Houses.row(site, [x, 4, w, 8],
        { to: 3.1 }); }
      for (const x of [7, 29, 51]) { Houses.row(site, [x, 6, 6, 6], { to: 2.3 }); }
    } else { Houses.row(site, [0, 0, 64, 12], { to: 3.2 }); }
    for (const [x, w] of [[0, 16], [48, 16]] as const) {
      Houses.row(site, [x, 18, w, 5], { to: 2, flat: true });
      Houses.row(site, [x, 23, w, 5], { to: 1.8 });
    }
    site.mass([19, 18, 1, 7], [0, 2]).mass([44, 18, 1, 7], [0, 2]);
  }
  private static south(site: WardSite): void {
    // A lane of three squares between the facing counters. The cart comes in from the north.
    for (const [y, west, east] of [[50, 'fruitstall', 'breadstall'], [55, 'potstall', 'bookstall'],
      [60, 'flowerstall', 'cheesestall']] as const) {
      site.thing(west, 0, [18, y, 2, 3], 0).thing(east, 0, [23, y, 2, 3], 2);
    }
    site.mark(0, [20, 60, 3, 2], { lies: 'petals' });
    Houses.row(site, [55, 31, 9, 9], { to: 1, front: 1, flat: true });
    Houses.row(site, [38, 48, 12, 16], { to: 1, front: 3 });
    Houses.row(site, [55, 46, 9, 18], { to: 1, front: 2 });
    Houses.row(site, [0, 46, 10, 18], { to: 1, front: 0 });
    if (!site.over(0, 0)) { Houses.row(site, [55, 40, 9, 6], { to: 1, front: 2, flat: true }); }
    for (const x of [18, 47]) { site.thing('brazier', 0, [x, 45]); }
    site.thing('sacks', 0, [48, 32]).thing('handcart', 0, [51, 41]).thing('handcart', 0, [20, 47]);
  }
}
