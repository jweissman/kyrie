import { ModuleSource, ModuleWriter, type VocabularyContext } from 'kyr-lang';
import { ModuleCanon } from '../campaign/module-canon';
import { GeneralStores } from './general-stores';
import { KyrTemplates } from './kyr-template';
import { RegionAnimals } from './region-animals';
import { RegionBooks } from './region-books';
import { RegionBorders } from './region-borders';
import { RegionElements } from './region-elements';
import { RegionFellows } from './region-fellows';
import { RegionGates } from './region-gates';
import { RegionGeography } from './region-geography';
import { RegionGrowth } from './region-growth';
import { RegionMarvels } from './region-marvels';
import { RegionMeetings } from './region-meetings';
import { RegionRoads } from './region-roads';
import { RegionRovers } from './region-rovers';
import { RegionSights } from './region-sights';
import { RegionSites } from './region-sites';
import { RegionTracts } from './region-tracts';
import { RegionTraffic } from './region-traffic';
import { RegionWeather } from './region-weather';
import { RegionWord } from './region-word';
import { RegionWorks } from './region-works';
import { RegionWriter, type Region, type Settlement } from './region-writer';
import { RegionZones } from './region-zones';
import { SettlementWriter } from './settlement-writer';
import { StoryPeople } from './story-people';
import { StrategicAtlas } from './strategic-atlas';

// A country's own lines, by their writers in order, a writer at a time (RegionWriter takes them whole; a country drawn
// ahead gives the loop its turns between them: Turns, OR-8500): what stands before its rumours, and what after.
export class CountryLines {
  private static readonly head = { generator: 'region-writer', construct: 'head' }; // (as values: OR-8067)
  static *before(region: Region, taken: Record<string, string>): Generator<void, string[]> {
    const lines: string[] = [
      ModuleSource.description(this.head, `${region.name}: ${RegionWriter.terrain(region.terrain)} country, home to `
        + `${RegionWriter.peoples(region)}, who keep the faith of ${region.deity}.${RegionGeography.meaning(region)}`),
      ModuleSource.place(this.head, { id: 'region', name: region.name, kind: 'region', parent: ModuleCanon.imbar }),
      ModuleSource.asserted(this.head, 'terrain', 'region', region.terrain)];
    for (const [i, s] of region.settlements.entries()) { lines.push(...SettlementWriter.lines(s, i, region)); yield; }
    // A city of the canon is built here: the canon's identity is seated in it (Dun Rìerdan: see WorldShape.seat).
    lines.push(...region.settlements.filter(s => s.seat).map(s => ModuleSource.asserted(this.head, 'seatOf', s.seat!, s.id)));
    // Each road runs through its own stretch of country, where travellers can be met or waylaid; the land decides
    // how long it takes and what it asks (see RegionGeography).
    lines.push(...RegionRoads.lines(region)); yield;
    lines.push(...RegionZones.lines(region)); yield;
    lines.push(...RegionSights.lines(region)); yield;
    lines.push(...RegionGrowth.lines(region)); yield;
    lines.push(...RegionMarvels.lines(region)); yield;
    lines.push(...RegionBorders.lines(region), ...RegionGates.lines(region)); yield;
    lines.push(...RegionSites.lines(region, taken));
    return lines;
  }
  static *after(region: Region, taken: Record<string, string>, vocabulary: VocabularyContext):
    Generator<void, string[]> {
    const lines = yield* RegionWorks.written(region, taken, vocabulary);
    lines.push(...RegionBooks.lines(region, taken)); yield;
    lines.push(...RegionFellows.lines(region)); yield;
    lines.push(...RegionTraffic.lines(region),
      // Finding a place is its own reward, once: a makers' work more than a cave (the owner, 1 November: hex
      // crawling encouraged, exploration rewarded).
      ...region.sites.map(w => ModuleSource.milestone({ generator: 'region-writer', construct: 'Milestone' },
        { id: `${w.id}_reached`, title: `found ${w.name}`, worth: w.work ? 20 : 10,
          when: ModuleWriter.call('been', 'party', w.id) })),
      ...region.calendar ? RegionWeather.lines(region, region.calendar) : []); yield;
    lines.push(...RegionTracts.lines(region)); yield;
    // What is met with in the open country (the owner's OWN-27), and what its lakes grew (RegionElements).
    lines.push(...RegionMeetings.lines(region)); yield;
    lines.push(...RegionAnimals.lines(region)); yield;
    lines.push(...RegionRovers.lines(region)); yield;
    lines.push(...RegionElements.lines(region), ...RegionWord.lines(region)); yield;
    lines.push(...StrategicAtlas.lines(region), ...region.settlements.flatMap(s => this.economy(s, region))); yield;
    // Where its ordinary gear and clothing are bought, kept by people named apart from everyone the country has.
    lines.push(...GeneralStores.lines(region, new Set(StoryPeople.country(region))));
    return lines;
  }
  // Trade comes and goes by the roads. While anyone tolls a road into a settlement its inn's meal is dearer and
  // is not made good; when the roads are open, and the farms have not been robbed, the inn restocks a sack a day.
  private static economy(s: Settlement, region: Region): string[] {
    const ways = RegionGeography.roads(region).filter(r => r.from.id === s.id || r.to.id === s.id).map(r => r.way);
    if (!ways.length) { return []; }
    const { price, stock } = SettlementWriter.stock(s, region);
    return KyrTemplates.declaredWhere(SettlementWriter.template, 'trade', { t: s.id,
      tolled: ways.map(w => `tolls(?collector, ${w})`).join(' or '),
      open: ways.map(w => `not tolls(?collector, ${w})`).join(' and '), dear: `${price + 1}`, price: `${price}`,
      stock: `${stock}`, at: SettlementWriter.standing(region, s, 'innkeeper') }, 'settlement');
  }
}
