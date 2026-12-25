import text from '../../data/origins/reference.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { Foundings } from './founding';
import { RegionKey } from './region-key';
import { FamilyNames } from '../canon/family-names';
import { StoryPeople } from './story-people';
import type { Region, Settlement } from './region-writer';

// The one who draws the maps of the country, in the reference game's first town: their loft up an outside stair by the
// town's heart, found only once it is known where they are (the map pinned up in Trader 2's house, asked after: the
// first town's jobs are uncovered by investigation). They sell no map: the map of the land comes with the fourth level
// (the owner, 24 December; DR-409). They pay for word of the country's sides, walked out to (RegionBounds).
// The author's Kyr is data/origins/reference.kyrt's surveyor groups; this binds it.
export class Surveyors {
  static readonly template = KyrTemplates.parse(text);
  static id(s: Settlement): string { return `${s.id}_surveyor`; }
  // Their name and pronoun, drawn by the town's key as its people's names are (FamilyNames).
  static named(region: Region, s: Settlement): { name: string; as: 'he' | 'she' } {
    const key = `${RegionKey.of(region)}:${s.id}:surveyor`, as = key.length % 2 ? 'she' : 'he';
    const name = FamilyNames.household({ key, people: s.folk ?? region.ancestry ?? 'human', roster: `${as}:hand`,
      taken: StoryPeople.country(region) }).hand;
    return { name: name ?? 'the surveyor', as };
  }
  // The words the template is filled with for a town, its ids as the module writing it names them.
  static values(region: Region, s: Settlement, ids: { loft: string; who: string; known: string; green: string;
    within: string }): Record<string, string> {
    const { name, as } = this.named(region, s);
    const heart = Foundings.of(region, region.settlements.indexOf(s)).heart;
    return { ...ids, name, as, heart, home: s.name };
  }
  // The reference game's first town: the loft, and the map pinned up in Trader 2's house that leads to it.
  static sought(region: Region, s: Settlement): string[] {
    const t = s.id, values = this.values(region, s, { loft: `${t}_survey`, who: this.id(s),
      known: `${t}_surveyor_known`, green: `${t}_green`, within: ` within ${t}` });
    return KyrTemplates.declared([...this.section('surveyor_loft'), ...this.section('surveyor_sought')],
      { ...values, dealer: `${t}_innkeeper`, house: `${t}_taproom` }, 'surveyor');
  }
  // A life's origin module, in a country outside the reference game's: the map held from the start, and said so.
  static held(): string[] { return KyrTemplates.declared(this.section('map_held'), {}, 'surveyor'); }
  static section(group: string): string[] {
    return this.template.sections.filter(x => x.group === group).flatMap(x => x.lines);
  }
}
