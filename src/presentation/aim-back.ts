import type { CampaignView } from '../campaign-view';
import { AimAnswer } from './aim-answer';
import { Guarded } from './guarded';
import { Knowing } from './knowing';
import type { Candidate } from './promotion';
import type { Screen } from './screen-types';

// What takes its time (wounds bound, a light lit) is not done beside a band that would fall on the company in a fight
// it could lose: the way back comes first, and it is done there (OR-13071). s0's mage was led in gold to bind Thea's
// wounds under the eyes of the forgotten wraiths, "more than the company can take", the way back up the stair her
// second row; and talirawe's to light a candle beside the haulers, whose own row said that it meant that fight. Both
// died of it. Never back to another such band.
export class AimBack {
  static from(campaign: CampaignView, { exits }: Pick<Screen, 'exits'>, cands: readonly Candidate[]):
    { way: Candidate; by: string } | undefined {
    const here = Knowing.here(campaign), band = here && Guarded.dreading(campaign, here);
    if (!band) { return undefined; }
    const way = cands.find(c => !c.barred && !c.held && c.whys.includes('retreat') && !AimAnswer.risky(c)
      && exits.some(e => e.id === c.exit && !Guarded.dreading(campaign, e.destination.id)));
    return way && { way, by: Guarded.named(campaign, band) };
  }
}
