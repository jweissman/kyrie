import text from '../../data/origins/reference.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { Foundings } from './founding';
import { RegionKey } from './region-key';
import { FamilyNames } from '../canon/family-names';
import { StoryPeople } from './story-people';
import { Earned } from 'kyr-lang';
import type { Region, Settlement } from './region-writer';

// The one who draws the maps of the country, in a town (the owner, 2 December: "openings stay in the hex ... you could
// earn a map quickly hopefully: ... you could visit a surveyor"): their loft up an outside stair by the town's heart,
// found only once it is known where they are, and the map of the land they sell (data/rules/belongings.kyr's
// buy_survey), which earns the world map. The author's Kyr is data/origins/reference.kyrt's surveyor groups;
// this binds it.
// In the reference game's first town they are sought (the map pinned up in Trader 2's house, asked after: the first
// town's jobs are uncovered by investigation); for a life whose reason lies across the hex, written with its origin in
// the town it begins in, their stair is in plain sight and said where it begins (told), so that its first step is
// within the hex.
export class Surveyors {
  static readonly template = KyrTemplates.parse(text);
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
  // Neither is placed while the world map is off (Earned.worldMap, the owner, 6 December): they would sell nothing.
  static sought(region: Region, s: Settlement): string[] {
    if (!Earned.worldMap) { return []; }
    const t = s.id, values = this.values(region, s, { loft: `${t}_survey`, who: `${t}_surveyor`,
      known: `${t}_surveyor_known`, green: `${t}_green`, within: ` within ${t}` });
    return KyrTemplates.declared([...this.section('surveyor_loft'), ...this.section('surveyor_sought')],
      { ...values, dealer: `${t}_innkeeper`, house: `${t}_taproom` }, 'surveyor');
  }
  // A life's origin module, in the town it begins in: the loft (its ids the module's own, within the town; the town
  // and its heart imported) and the surveyor known from the first, said where it begins.
  static told(region: Region, s: Settlement): string[] {
    if (!Earned.worldMap) { return []; }
    const values = this.values(region, s, { loft: 'survey', who: 'mapmaker', known: '',
      green: 'surveygreen', within: ' within surveytown' });
    return KyrTemplates.declared([...this.section('surveyor_imported'), ...this.section('surveyor_loft'),
      ...this.section('surveyor_told')], values, 'surveyor');
  }
  private static section(group: string): string[] {
    return this.template.sections.filter(x => x.group === group).flatMap(x => x.lines);
  }
}
