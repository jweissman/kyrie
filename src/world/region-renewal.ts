import { Draw } from './land/draw';
import { WrittenKyr } from './written-kyr';
import { RegionDwellers } from './region-dwellers';
import { Canon } from '../canon/canon';
import type { VocabularyContext } from 'kyr-lang';
import { RegionEcology } from './region-ecology';
import type { WorkPlan } from './history/work-plans';
import type { Region, Site } from './region-writer';
import { RegionKey } from './region-key';
import { KyrTemplates } from './kyr-template';
import text from '../../data/generation/works/renewal.kyrt' with { type: 'text' };

// A region goes on after a company has been through it. A work left empty (whatever lived in it dead, or nothing
// there but the company) stays empty only a while: some days later the beasts of its kind of country move in, as
// they would anywhere a den stands free. The settlement nearest notices (the flocks brought in, nobody on that road
// after dark), the innkeeper talks of it, and whoever clears it again is thanked for it, once. A work is taken again
// only once: after that it is left to the weather. Its Kyr is the author's, in data/generation/works/renewal.kyrt
// (OR-2560); this draws who moves in and when, and fills it.
export class RegionRenewal {
  static readonly template = KyrTemplates.parse(text);
  // What every region declares once: whether a work stands empty, how many nights until something takes it, and
  // where what has not yet come is meanwhile.
  static lines(): string[] {
    return KyrTemplates.group(this.template, 'region', {}, 'renewal');
  }
  static work(region: Region, site: Site, at: {
    plan: WorkPlan; written: string[]; values: Record<string, string>; vocabulary: VocabularyContext
  }): string[] {
    const { plan, written, values, vocabulary } = at;
    if (!plan.lair || plan.great) { return []; }
    const habitat = RegionEcology.habitat(region, site), beast = RegionEcology.den(region, habitat);
    if (!beast) { return []; }
    const q = JSON.stringify, w = site.id, lair = `${w}_${plan.lair}`, comers = `${w}_newcomers`;
    const draw = new Draw(`${RegionKey.of(region)}:${w}:renewal`), nights = 4 + Math.floor(draw.next() * 6);
    const thanks = 10 * (2 + plan.danger + beast.count), they = beast.label.replace(/^the /, '');
    // Empty when whoever the work held is dead (not the peaceable, who live there); when it held no one, once the
    // company has been in its den.
    const kyr = WrittenKyr.of(written, vocabulary), held = kyr.people().filter(p => !kyr.peaceable(p));
    const empty = held.length ? held.map(p => `not able(${p})`).join(' and ') : `at(party, ${lair})`;
    return [...KyrTemplates.group(this.template, 'work', { w, lair, comers, name: q(beast.label),
      told: beast.label.replace(/^t/, 'T'), role: beast.role, site: site.name, species: beast.species,
      count: String(beast.count), level: String(plan.danger + 1), nights: String(nights), empty, town: values.town!,
      keeper: values.keeper!, they, are: beast.count > 1 ? 'are' : 'is', thanks: String(thanks) }, 'renewal'),
    // Moved in, they are heard from the rooms beside theirs as whoever was there before them was.
    ...RegionDwellers.lines(kyr, { id: comers, room: lair, temperament: 'territorial',
      kind: Canon.creature(beast.species).type })];
  }
}
