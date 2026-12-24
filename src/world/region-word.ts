import { RegionElements } from './region-elements';
import { RegionGeography } from './region-geography';
import { ReferenceSettlement } from './reference-settlement';
import { ModuleSource } from './kyr-values';
import { Terrain } from './land/terrain';
import type { Region } from './region-writer';

// Where word of what is done goes, in a country (data/rules/discovery.kyr: noised): from each of its towns, its old
// places and the places its land grew, to the two towns nearest; and whose each town's talk is, the reference game's
// too (who keeps an inn there, and who a shop, is known by it: roles.kyr). Word never goes to the reference game's own
// town, which hears of nothing out in the country (OR-1074; ScenarioWord.towns), though what is done there is heard of
// in the next. What is told, and in what words, is each story's own to say, in Kyr.
export class RegionWord {
  static readonly towns = 2;
  static readonly hears = { innkeeper: 'inn_talk', merchant: 'shop_talk', priest: 'shrine_talk' };
  // Each place with the towns its word goes to, the nearest first.
  static goes(region: Region): Map<string, string[]> {
    const land = RegionGeography.atlas(region).land, towns = ReferenceSettlement.others(region);
    const from = [...region.settlements, ...region.sites,
      ...RegionElements.of(region).filter(e => e.option.is === 'place')];
    return new Map(from.flatMap(({ id, cell }) => cell === undefined ? [] : [[id, towns
      .filter(t => t.id !== id && t.cell !== undefined).map(t => ({ t, far: Terrain.distance(land, t.cell!, cell) }))
      .sort((a, b) => a.far - b.far || (a.t.id < b.t.id ? -1 : 1)).slice(0, this.towns).map(({ t }) => t.id)]]));
  }
  static lines(region: Region): string[] {
    const origin = { generator: 'region-word', construct: 'Initially' };
    return [...[...this.goes(region)].flatMap(([from, to]) => to.map(t => ModuleSource.asserted(origin, 'wordGoes', from, t))),
      ...region.settlements.flatMap(t => Object.entries(this.hears)
        .map(([who, talk]) => ModuleSource.asserted(origin, 'hearsTalk', `${t.id}_${who}`, t.id, talk)))];
  }
}
