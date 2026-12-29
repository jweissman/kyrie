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
import { RegionPastimes } from './region-pastimes';
import { RegionRoads } from './region-roads';
import { RegionRovers } from './region-rovers';
import { RegionShut } from './region-shut';
import { RegionSights } from './region-sights';
import { RegionSites } from './region-sites';
import { MintSite } from './deep/mint';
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
import { TownHires } from './town-hires';
import { ReferenceSettlement } from './reference-settlement';
import { Village } from './village';

// A country's own lines, by their writers in order, a writer at a time (RegionWriter takes them whole; a country drawn
// ahead gives the loop its turns between them: Turns.gathered, OR-8500): what stands before its rumours, and what
// after.
export class CountryLines {
  private static readonly head = { generator: 'region-writer', construct: 'head' }; // (as values: OR-8067)
  static *before(region: Region, taken: Record<string, string>): Generator<string[], void> {
    yield [
      ModuleSource.description(this.head, `${region.name}: ${RegionWriter.terrain(region.terrain)} country, home to `
        + `${RegionWriter.peoples(region)}, who keep the faith of ${region.deity}.${RegionGeography.meaning(region)}`),
      ModuleSource.place(this.head, { id: 'region', name: region.name, kind: 'region', parent: ModuleCanon.imbar }),
      ModuleSource.asserted(this.head, 'terrain', 'region', region.terrain)];
    for (const [i, s] of region.settlements.entries()) { yield SettlementWriter.lines(s, i, region); }
    // And what is had in the town near the village a life begins in, and nowhere else (DR-510).
    const town = Village.town(region);
    if (town) { yield [...ReferenceSettlement.beyond(region, town), ...TownHires.lines(region, town)]; }
    // A city of the canon is built here: the canon's identity is seated in it (Dun Rìerdan: see WorldShape.seat).
    yield region.settlements.filter(s => s.seat).map(s => ModuleSource.asserted(this.head, 'seatOf', s.seat!, s.id));
    // Each road runs through its own stretch of country, where travellers can be met or waylaid; the land decides
    // how long it takes and what it asks (see RegionGeography).
    yield RegionRoads.lines(region);
    yield RegionZones.lines(region);
    yield RegionSights.lines(region);
    yield RegionGrowth.lines(region);
    yield RegionMarvels.lines(region);
    yield RegionBorders.lines(region); yield RegionGates.lines(region);
    yield RegionSites.lines(region, taken);
  }
  static *after(region: Region, taken: Record<string, string>, vocabulary: VocabularyContext):
    Generator<string[], void> {
    yield* RegionWorks.written(region, taken, vocabulary);
    yield RegionBooks.lines(region, taken);
    yield RegionFellows.lines(region);
    yield RegionTraffic.lines(region);
    // Finding a place is its own reward, once: a makers' work more than a cave (the owner, 1 November: hex crawling
    // encouraged, exploration rewarded). Said by the name the company knows it by: "found Marsh Hold" had named a
    // walled keep on its rise to one who had only walked up to it (the narration audit, 28 December).
    yield region.sites.map(w => ModuleSource.milestone({ generator: 'region-writer', construct: 'Milestone' },
      { id: `${w.id}_reached`, title: `found {${w.id}}`, worth: w.work ? 20 : 10,
        when: ModuleWriter.call('been', 'party', w.id) }));
    if (region.calendar) { yield RegionWeather.lines(region, region.calendar); }
    yield RegionTracts.lines(region);
    yield MintSite.sounding();
    // What is met with in the open country (the owner's OWN-27), and what its lakes grew (RegionElements).
    yield RegionMeetings.lines(region);
    yield RegionAnimals.lines(region);
    yield RegionRovers.lines(region);
    yield RegionElements.lines(region); yield RegionWord.lines(region);
    // The small pleasures met about it, by day and by night (OR-11379).
    yield RegionPastimes.lines(region);
    yield StrategicAtlas.lines(region); yield region.settlements.flatMap(s => this.economy(s, region));
    // Where its ordinary gear and clothing are bought, kept by people named apart from everyone the country has.
    yield GeneralStores.lines(region, new Set(StoryPeople.country(region)));
    // What each town's shop and shrine keep shut, to be forced before their keepers or behind their backs (OR-12680).
    yield region.settlements.flatMap(s => RegionShut.lines(region, s));
  }
  // Trade comes and goes by the roads. While anyone tolls a road into a settlement its inn's meal is dearer and
  // is not made good; when the roads are open, and the farms have not been robbed, the inn restocks a sack a day.
  private static economy(s: Settlement, region: Region): string[] {
    const ways = RegionGeography.roads(region).filter(r => r.from.id === s.id || r.to.id === s.id).map(r => r.way);
    if (!ways.length) { return []; }
    const { stock } = SettlementWriter.stock(s, region);
    const at = { t: s.id,
      tolled: ways.map(w => `tolls(?collector, ${w})`).join(' or '),
      open: ways.map(w => `not tolls(?collector, ${w})`).join(' and '), stock: `${stock}`,
      at: SettlementWriter.standing(region, s, 'innkeeper') };
    // (Why food is dear is asked where there is an inn: the village's healer has three things to talk of, OR-13291.)
    return ['trade', ...ReferenceSettlement.is(region, s) ? [] : ['dear']].flatMap(group =>
      KyrTemplates.declaredWhere(SettlementWriter.template, group, at, 'settlement'));
  }
}
