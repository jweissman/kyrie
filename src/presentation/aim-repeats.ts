import type { CampaignView } from '../campaign-view';
import { Processes } from '../process';
import { Undertakings } from './undertakings';
import type { CompanyRecall } from './company-recall';

// An act done again and again for an aim that counts (OR-8094; the owner, 9 December: gold paths "in circles"): the
// commoner's living holds while wages(party) < 20, and a day's hire adds three; done once, the hire had counted as
// done at the store (Glance.done), so the store led nothing for the aim, the page led away toward the headland, the
// aim led back, and round four times, a torch bought each time. An act whose own changes increase what the followed
// aim's condition counts toward a number is never done for the aim while the aim holds: doing it again is the step.
export class AimRepeats {
  static of(campaign: CampaignView, command: string): boolean {
    const def = Undertakings.followed(campaign);
    return !!def && Processes.of(campaign, def).repeats(command.split('(')[0]!);
  }
  // Whether an act done here for the aim is still its step: tried and not come off (CompanyRecall.missed, OR-241), or
  // one the aim counts on doing again.
  static again(campaign: CampaignView, recall: CompanyRecall, here: string, command: string): boolean {
    return recall.missed(here, command) || this.of(campaign, command);
  }
}
