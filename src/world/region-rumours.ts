import { RegionGeography, type Seat } from './region-geography';
import { RegionSites } from './region-sites';
import { Terrain } from './land/terrain';
import { ReferenceSettlement } from './reference-settlement';
import type { Region } from './region-writer';
import { KyrTemplates } from './kyr-template';
import settlement from '../../data/generation/town/settlement.kyrt' with { type: 'text' };

// What is out in the country round a town, as whoever keeps travellers there would tell it: the old places nearest
// it, each by its name, how it looks and where it stands, and how to find it. A fresh company could find no dungeon to
// go to (the owner's own session, 7 November: "It seems galling I can't find anything or start quests or just find a
// dungeon and fight things"): a country's sites were heard of only by asking after each by a name nobody had said,
// and the map of a company come into it held one cave not made out. One question at the inn now tells the nearest
// few, and they are on the map, heard of, with the way to each; what lies in them is for the company to find, unless
// it is known to all: a place a kit's band has made its own is told as theirs (region.told: FH-24).
export class RegionRumours {
  static readonly most = 3;
  // What the innkeeper tells of the country round, in the author's words (data/generation/town/settlement.kyrt).
  static readonly template = KyrTemplates.parse(settlement);
  private static said(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.declaredWhere(this.template, group, values, 'rumours');
  }
  static lines(region: Region): string[] {
    const seats = RegionRumours.told(region);
    return region.settlements.flatMap(town => {
      // The reference game's town tells of nothing out in the country but its own old woods (the owner, 26 November:
      // "the First Town and the Big Dungeon and not much else around at all"): the count of the country's nearest old
      // places had sent a fresh company hours down the roads to them, past the woods and the way down under them.
      const near = ReferenceSettlement.is(region, town) ? [] : RegionRumours.nearest(region, town, seats);
      // That it has been told, for an aim to go on from (the debt: asked at the inn, out to what was told of).
      const told = this.said('told', { t: town.id, name: town.name });
      if (!near.length) { return told; }
      const keeper = `${town.id}_innkeeper`;
      const held = region.told ?? {};
      const named = near.map(s => `${s.site.name}: ${RegionSites.look(s.site, region)} in ${RegionSites.where(s, region)}`
        + (held[s.site.id] ? `, ${held[s.site.id]}` : ''));
      return [...told, ...this.said('asked', { t: town.id, keeper, named: named.join('. '),
        known: near.map(s => `Assert knows(actor, ${s.site.id}_named). Assert knows(actor, ${s.site.id}_found).`).join(' ') })];
    });
  }
  // What an innkeeper tells a newcomer of: not the makers' great works, nor their deep ones, whose halls go down to
  // what kills a company new to the road (the debt's first errand, sent to the nearest, had come to Lapisrecs' long
  // gallery and a mummy that killed a lone first-level warrior at its door: register M19-233). Those are found later,
  // by the way down under a town or by word of them.
  static told(region: Region): Seat[] {
    return RegionGeography.seats(region)
      .filter(s => !s.site.work?.great && !s.site.work?.deep && !s.site.work?.imperial);
  }
  // Every site some town's count tells of.
  static counted(region: Region): Set<string> {
    const seats = RegionRumours.told(region);
    return new Set(region.settlements.filter(town => !ReferenceSettlement.is(region, town))
      .flatMap(town => RegionRumours.nearest(region, town, seats).map(s => s.site.id)));
  }
  // The sites nearest a town, by the land between.
  static nearest(region: Region, town: Region['settlements'][number], seats: Seat[]): Seat[] {
    const land = RegionGeography.atlas(region).land;
    if (town.cell === undefined) { return []; }
    return seats.filter(s => s.site.cell !== undefined)
      .map(s => [Terrain.distance(land, town.cell!, s.site.cell!), s] as const)
      .sort((a, b) => a[0] - b[0]).slice(0, RegionRumours.most).map(([, s]) => s);
  }
}
