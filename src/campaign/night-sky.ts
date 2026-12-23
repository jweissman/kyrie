import { ModuleWriter } from 'kyr-lang';
import { SettingPort } from '../ports/setting-port';
import { Calendar } from '../time/calendar';
import { PartyCapabilities } from '../rules/party-capabilities';
import type { CampaignView } from '../campaign-view';
import { PlaceShelter } from './place-shelter';

// A month of Imbar is a moon: thirty days from new to new.
const phases = ['a new moon', 'a thin crescent moon', 'the moon at its first quarter', 'a waxing moon, near full',
  'the full moon', 'a waning moon', 'the moon at its last quarter', 'an old crescent moon'];

// The night sky as the company reads it (see NightSky.of).
// star: the bright star of the month's sign by the name everyone knows it by, seen by anyone (the sign is named only by
// one who reads the stars).
// phase: the moon's age as a share of its month, 0 new and .5 full, for an instrument that draws it (OR-9700).
export interface Night { dark: boolean; moon: string; phase: number; star?: string;
  sign?: { id: string; name: string; line: string };
  own?: { name: string; alone: boolean } }
// The sky instrument's reading (presentation/instruments.ts) and the night's telling (narrative/night-skies.ts) both
// ask it, beneath both: it had been Instruments.night, and the narrative folder reached up into presentation for it
// (test/small/cycles).
export class NightSky {
  // The night sky as the company reads it, the one reading the instrument says and the night's telling tells (Fun
  // Friday's night sky: src/narrative/night-skies.ts): out under the sky only; the moon by its phase, and the month's
  // bright star by its common name, which anyone sees (Fun Friday, 24 December: a sky for every life); the sign rising
  // this month named only by one who reads the stars; and whose sign it is, of the company's (chosen at creation:
  // OR-13), one who came alone told of their own.
  // Of a place and the hour as the screen says them, never the screen itself: the night's telling reads it in the
  // middle of the act that watches the sky, when no frame may be built (MT-24).
  static of(campaign: CampaignView, at: { place: string; daylight: string }): Night | undefined {
    const start = campaign.readout.calendar;
    // Under the sky as the narrator reckons it (PlaceShelter): a town's green declares no shelter and is out of
    // doors (the instrument had read only places that declare themselves open: Porthalen's green had no sky at night).
    if (!start || PlaceShelter.of(campaign, at.place) !== 'outdoors') { return undefined; }
    const date = Calendar.date(start, campaign.readout.elapsed);
    const dark = ['night', 'evening'].includes(at.daylight);
    const rising = SettingPort.sky.signs.find(s => s.month === date.name);
    const sign = this.reader(campaign) ? rising : undefined;
    const age = Math.floor(((date.day - 1) / 30) * phases.length) % phases.length, moon = phases[age]!;
    const own = sign && this.born(campaign, sign.id);
    return { dark, moon, phase: age / phases.length, ...rising?.star ? { star: rising.star } : {},
      ...sign ? { sign: { id: sign.id, name: sign.name, line: sign.line } } : {},
      ...own ? { own } : {} };
  }
  // Whose sign it is, of the company's, if one was born under it: by name, and whether they came alone.
  private static born(campaign: CampaignView, sign: string): Night['own'] {
    const ids = campaign.readout.partyIds;
    const under = campaign.readout.creatures.find(c => ids.includes(c.id) && c.sign === sign);
    return under && { name: under.name, alone: ids.length === 1 };
  }
  // Whether anyone of the company reads the stars: trained in Astronomy (or the wayfinding and lore that read them
  // too), or granted the capability by the world (the old orrery turned: the company's, where training is one's own).
  private static readonly readers = ['astronomy', 'wayfinding', 'lore'];
  private static reader(campaign: CampaignView): boolean {
    const ids = new Set(campaign.readout.partyIds), who = campaign.playerActor ?? 'party', w = campaign.world;
    return (w.relates('capable') && w.test(ModuleWriter.call('capable', who, 'astronomy')))
      || campaign.readout.creatures.filter(c => ids.has(c.id))
        .some(c => NightSky.readers.some(skill => PartyCapabilities.skilled(campaign.catalog, skill, c)));
  }
}
