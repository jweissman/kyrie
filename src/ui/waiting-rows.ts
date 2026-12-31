import type { CampaignView } from '../campaign-view';
import type { KnownNames } from '../presentation/known-names';
import { CampaignReading } from '../presentation/campaign-reading';
import { CharacterSheets } from '../presentation/character-sheet';
import { CompanyTerms, type Terms } from '../presentation/company-terms';
import type { Screen } from '../presentation/screen-types';
import { Portraits } from './portraits';

// Whoever of the company was told to wait and waits still, wherever it has got to since: as they are and where
// (OR-13999: one asked to stay was on no page from the next room on). And the terms of whoever goes with it.
export class WaitingRows {
  static shown(campaign: CampaignView, names: KnownNames): Pick<Screen, 'waiting'> {
    const waiting = CampaignReading.waiting(campaign).flatMap(who => {
      const name = names.get(who) ?? who, as = CharacterSheets.whole(campaign, who, name);
      if (!as) { return []; }
      const portrait = Portraits.of(campaign, who), b = CampaignReading.bargain(campaign, who);
      const { line, level, hp, maxHp, sheet } = as;
      return [{ id: who, name: name.split(', ')[0]!, line, level, hp, maxHp, sheet, ...portrait ? { portrait } : {},
        said: CompanyTerms.waiting(b), ...b.at ? { place: b.at.id } : {},
        ...b.at?.id === b.here ? { here: true as const } : {} }];
    });
    return waiting.length ? { waiting } : {};
  }
  static terms(campaign: CampaignView, ref: string | undefined, name: string): { terms?: Terms } {
    const as = CampaignReading.joined(campaign, ref);
    return as ? { terms: CompanyTerms.of(CampaignReading.bargain(campaign, as), name) } : {};
  }
}
