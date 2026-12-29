import type { CampaignView } from '../campaign-view';
import { BandNames } from '../narrative/band-names';
import { CompanySenses } from './company-senses';
import { Knowing } from './knowing';
import { Words } from './words';

// What each creature is called in its own fight: as BandNames has it, but one named by the place the company stands in
// without that place. The page is headed "the bone-house", and "the dead cat of the bone-house" had stood in each of
// six lines of its fight, and broken the row that aims at it (OR-13462). Told of somewhere else, as in an obituary,
// it is called by all of its name (BandNames).
export class FoesCalled {
  static of(campaign: CampaignView): Map<string, string> {
    return new Map([...BandNames.of(campaign)].map(([id, name]) => [id, this.there(campaign, name)]));
  }
  static there(campaign: CampaignView, name: string): string {
    const here = / of /.test(name) && /^(the|a|an) /i.test(name) && Knowing.here(campaign);
    return here ? name.replace(` of ${Words.definite(CompanySenses.label(campaign, here))}`, '') : name;
  }
}
