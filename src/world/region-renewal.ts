import { Draw } from './land/draw';
import { WrittenKyr } from './written-kyr';
import { RegionDwellers } from './region-dwellers';
import { DeepSounds } from './deep/deep-sounds';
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
    const { plan, written, values, vocabulary } = at, taken = this.taken(region, site, plan);
    if (!taken) { return []; }
    const q = JSON.stringify, w = site.id, { beast, lair, comers, told, thanks } = taken;
    const draw = new Draw(`${RegionKey.of(region)}:${w}:renewal`), nights = 4 + Math.floor(draw.next() * 6);
    const they = beast.label.replace(/^the /, '');
    // Empty when whoever the work held is dead (not the peaceable, who live there); when it held no one, once the
    // company has been in its den.
    const kyr = WrittenKyr.of(written, vocabulary), held = kyr.people().filter(p => !kyr.peaceable(p));
    const empty = held.length ? held.map(p => `not able(${p})`).join(' and ') : `at(party, ${lair})`;
    return [...KyrTemplates.group(this.template, 'work', { w, lair, comers, name: q(beast.label),
      told, role: beast.role, site: site.name, species: beast.species,
      count: String(beast.count), level: String(plan.danger + 1), nights: String(nights), empty, town: values.town!,
      keeper: values.keeper!, keeperat: values.keeperat!, they, are: beast.count > 1 ? 'are' : 'is', thanks }, 'renewal'),
    // Moved in, they are heard from the rooms beside theirs as whoever was there before them was.
    ...RegionDwellers.lines(kyr, { id: comers, room: lair, temperament: 'territorial',
      ...DeepSounds.of(beast.species) })];
  }
  // Who moves into a work left empty, into which room of it, and what the shepherds give to be rid of them: none where
  // the plan keeps no den, or the country has no beast to den in it.
  static taken(region: Region, site: Site, plan: WorkPlan): { beast: NonNullable<ReturnType<typeof RegionEcology.den>>;
    lair: string; comers: string; told: string; thanks: string } | undefined {
    const beast = plan.lair && !plan.great ? RegionEcology.den(region, RegionEcology.habitat(region, site)) : undefined;
    return beast && { beast, lair: `${site.id}_${plan.lair}`, comers: `${site.id}_newcomers`,
      told: beast.label.replace(/^t/, 'T'), thanks: String(10 * (2 + plan.danger + beast.count)) };
  }
}
