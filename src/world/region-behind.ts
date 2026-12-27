import text from '../../data/generation/wild/roving.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { ModuleSource } from './kyr-values';
import { Terrain } from './land/terrain';
import { RegionGeography } from './region-geography';
import { RegionKey } from './region-key';
import { RegionTracts } from './region-tracts';
import type { Region, Settlement } from './region-writer';

// Whom a country's footpads answer to (DR-485, OR-12576): one of the institutions roving.kyrt has in its `who`
// group, or nobody, drawn for the country; run from the settlement nearest the footpads that is not the first town, and
// coming to a company that has put them down wherever on the country's roads it is.
export class RegionBehind {
  static readonly template = KyrTemplates.parse(text);
  static readonly nobody = 'nobody';
  static lines(region: Region, footpads: { r: string; home: number; folk: string }): string[] {
    const { r, home, folk } = footpads, seat = this.seat(region, home);
    const who = KyrTemplates.choose(this.template, `${RegionKey.of(region)}:behind`).find(s => s.group === 'who')!;
    if (!seat || who.option === this.nobody) { return []; }
    return [...this.written(who.option, { r, folk, seat: seat.id, seatname: seat.name }),
      ...this.roads(region).map(p => ModuleSource.asserted({ generator: 'region-behind', construct: 'Initially' },
        'roams', `${r}b`, p))];
  }
  // One of them, written for the footpads they are behind.
  static written(who: string, at: { r: string; folk: string; seat: string; seatname: string }): string[] {
    const own = this.template.sections.find(s => s.option === who)!, { r } = at;
    return KyrTemplates.declared([...KyrTemplates.met(this.template, 'account', {}), ...own.lines],
      { ...at, b: `${r}b`, h: `${r}h`, what: own.said[0]! }, 'behind');
  }
  private static seat(region: Region, home: number): Settlement | undefined {
    const { land } = RegionGeography.atlas(region);
    return region.settlements.slice(1).filter(s => s.cell !== undefined)
      .sort((a, b) => Terrain.distance(land, a.cell!, home) - Terrain.distance(land, b.cell!, home))[0];
  }
  // Every road's own place, and the stretches it goes over out of its towns.
  private static roads(region: Region): string[] {
    const roads = RegionGeography.roads(region), towns = new Set(region.settlements.map(s => s.cell));
    const cells = new Set(roads.flatMap(r => r.route.cells).filter(c => !towns.has(c)));
    return [...roads.map(r => r.way), ...[...cells].map(c => RegionTracts.id(c))];
  }
}
