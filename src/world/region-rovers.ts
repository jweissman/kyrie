import { ModuleSource } from './kyr-values';
import text from '../../data/generation/wild/roving.kyrt' with { type: 'text' };
import { Draw } from './land/draw';
import { Terrain, type Land } from './land/terrain';
import { KyrTemplates } from './kyr-template';
import { RegionGeography } from './region-geography';
import { RegionTracts } from './region-tracts';
import { RegionMeetings } from './region-meetings';
import type { Region } from './region-writer';
import { RegionKey } from './region-key';
import { RegionBorders } from './region-borders';
import { RegionBehind } from './region-behind';

// Who goes about the open country of a generated region, and comes upon a company crossing it (the owner's blocking
// report of 11 November: ordinary exploration felt empty; a meeting holds one stretch in ten, an animal one in eight of
// the rest, and nothing came to a company between them). A few rovers, one for about every forty stretches and never
// more than six, each drawn from data/generation/wild/roving.kyrt, each starting in a stretch of its own and ranging
// over those within a few hexes of it; one comes to the stretch the company is in, by day, on the watch's die, once
// (see the template). A danger ranges only away from the roads and the towns; the night's band, only in the dark.
export class RegionRovers {
  static readonly template = KyrTemplates.parse(text);
  static readonly most = 6;
  static readonly range = 3;
  static lines(region: Region): string[] {
    const land = RegionGeography.atlas(region).land, cells = RegionTracts.cells(region);
    const away = this.away.bind(this, land, [...RegionGeography.roads(region).flatMap(r => r.route.cells),
      ...region.settlements.flatMap(s => s.cell === undefined ? [] : [s.cell])]);
    const homes: number[] = [];
    for (const c of Draw.ranked(`${RegionKey.of(region)}:rovers`, cells)) {
      if (homes.length >= Math.min(this.most, Math.round(cells.length / 40))) { break; }
      if (homes.every(h => Terrain.distance(land, h, c) > this.range)) { homes.push(c); }
    }
    if (!homes.length) { return []; }
    const once = this.template.sections.filter(s => s.group === 'country').flatMap(s => s.lines);
    return [...KyrTemplates.declared(once, {}, 'roving country'), ...homes.flatMap(home => this.write(region, home, cells.filter(c =>
      Terrain.distance(land, home, c) <= this.range), away)), ...this.road(region, land), ...this.night(region, land)];
  }
  // One band besides that goes up and down a stretch of the country's roads, away from its towns (roving.kyrt's road
  // group): drawn apart from the rest, so that every other rover is as it was.
  private static road(region: Region, land: Land): string[] {
    const towns = region.settlements.flatMap(s => s.cell === undefined ? [] : [s.cell]);
    const road = [...new Set(RegionGeography.roads(region).flatMap(r => r.route.cells))]
      .filter(c => towns.every(t => Terrain.distance(land, t, c) >= 2));
    const section = this.template.sections.find(s => s.group === 'road');
    if (!road.length || !section) { return []; }
    const home = Draw.ranked(`${RegionKey.of(region)}:rovers:road`, road)[0]!;
    const town = region.settlements.filter(s => s.cell !== undefined)
      .sort((a, b) => Terrain.distance(land, a.cell!, home) - Terrain.distance(land, b.cell!, home))[0];
    const values = { r: `wr${home}r`, home: RegionTracts.id(home), folk: region.ancestry, town: town?.name ?? region.name };
    const ranges = road.filter(c => Terrain.distance(land, home, c) <= this.range);
    // The roads those stretches are of, each a place of its own (RegionRoads), where whoever walks a road is: it had
    // gone over the country beside them and stood on none, and 25 hours of road had met nobody (OR-12097). And the
    // marches, where the roads go out of the country: as far from any town as a road goes (OR-9580).
    const ways = RegionGeography.roads(region).filter(r => r.route.cells.some(c => ranges.includes(c))).map(r => r.way);
    return [...KyrTemplates.declared(section.lines, values, 'roving'), ...ranges.map(c => this.roams(values.r, c)),
      ...[...ways, ...this.marches(region)].map(p => this.declared('haunts', values.r, p)),
      ...RegionBehind.lines(region, { ...values, home })];
  }
  // One band besides that goes about by night (roving.kyrt's night group: a pack, or the hungry dead), over a stretch
  // of the country away from its towns, roads and all: met only in the dark, once (the owner, 26 November: danger at
  // night, a little). Drawn apart from the rest, so that every other rover is as it was.
  private static night(region: Region, land: Land): string[] {
    const towns = region.settlements.flatMap(s => s.cell === undefined ? [] : [s.cell]);
    const open = RegionTracts.cells(region).filter(c => towns.every(t => Terrain.distance(land, t, c) >= 2));
    const options = this.template.sections.filter(s => s.group === 'night');
    if (!open.length || !options.length) { return []; }
    const key = `${RegionKey.of(region)}:rovers:night`, home = Draw.ranked(key, open)[0]!;
    const section = new Draw(key).weighted(options.map(o => [o, o.weight] as const));
    const values = { r: `wr${home}n`, home: RegionTracts.id(home) };
    const ranges = open.filter(c => Terrain.distance(land, home, c) <= this.range);
    return [...KyrTemplates.declared(section.lines, values, 'roving'),
      ...ranges.map(c => this.roams(values.r, c))];
  }
  // The country's marches: the places at its edges where its roads go out (RegionBorders).
  private static marches(region: Region): string[] {
    return (RegionGeography.atlas(region).borders ?? []).map(b => RegionBorders.room(b));
  }
  // Where a rover goes about, declared as a value (ModuleSource: AX-04), its Kyr beside.
  private static roams(rover: string, c: number): string { return this.declared('roams', rover, RegionTracts.id(c)); }
  private static declared(relation: string, rover: string, place: string): string {
    return ModuleSource.asserted({ generator: 'region-rovers', construct: 'Initially' }, relation, rover, place);
  }
  // Two stretches or more from any road or town (busy).
  private static away(land: Land, busy: number[], c: number): boolean {
    return busy.every(o => Terrain.distance(land, o, c) >= 2);
  }
  private static write(region: Region, home: number, ranges: number[], away: (c: number) => boolean): string[] {
    const lead = RegionMeetings.lead(region, home), danger = away(home);
    const options = this.template.sections.filter(s => s.group === 'any' && (lead || !s.said.includes('lead'))
      && (danger || !s.said.includes('danger')));
    if (!options.length) { return []; }
    const draw = new Draw(`${RegionKey.of(region)}:rover:${home}`), section = draw.weighted(options.map(o => [o, o.weight] as const));
    // A danger goes about only where it may be met: away from the roads and the towns.
    const where = section.said.includes('danger') ? ranges.filter(away) : ranges, she = draw.chance(0.5);
    const values = { r: `wr${home}`, home: RegionTracts.id(home), ...RegionMeetings.who(region, home, she),
      ...lead && section.said.includes('lead') ? RegionMeetings.toward(region, home, lead) : {} };
    return [...KyrTemplates.declared(section.lines, values, 'roving'),
      ...where.map(c => this.roams(`wr${home}`, c))];
  }
}
