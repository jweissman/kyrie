import type { CampaignView } from '../campaign-view';
import type { Operator } from 'kyr-lang';
import { ChoiceWording } from './choice-wording';
import { CompanyRecall } from './company-recall';
import { PlayerFrame } from './player-frame';
import type { Spent } from './tries';

// A try that did not come off, and whether it is worth another as things now stand (Tries): what the company remembers
// of it, against the chance the act has now.
export class TriedAgain {
  // Whether an act tried here has never come off, and may be led again.
  static worth(campaign: CampaignView, place: string, command: string, act = this.act(campaign, command)): boolean {
    return CompanyRecall.of(campaign).missed(place, command, () => act && ChoiceWording.likelihood(campaign, act));
  }
  // Whether it has never come off here, and is worth no other until something changes.
  static spent(campaign: CampaignView, place: string, command: string, act = this.act(campaign, command)): boolean {
    return CompanyRecall.of(campaign).failing(place, command) && !this.worth(campaign, place, command, act);
  }
  // That said of it, by its row's own words, with what would make it worth another.
  static said(campaign: CampaignView, { act, label }: Spent): string {
    const row = this.act(campaign, act);
    return row && ChoiceWording.likelihood(campaign, row) === 0
      ? `${label}: that cannot come off as you are. It wants somebody along who does it better, or a tool for it.`
      : `${label}: that has failed twice. Try again after a night's sleep, or with somebody along who does it better.`;
  }
  // By its row here, else by its name: a try that stopped the aim at a place is asked of from elsewhere.
  private static act(campaign: CampaignView, command: string): Operator | undefined {
    return PlayerFrame.of(campaign).row(command)?.action ?? campaign.operator(command);
  }
}
