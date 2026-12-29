import type { Operator } from 'kyr-lang';
import { ChoiceWording } from './choice-wording';
import { CompanyRecall } from './company-recall';
import type { PlayerFrame } from './player-frame';
import type { Spent } from './tries';

// A try that did not come off, and whether it is worth another as things now stand (Tries): what the company remembers
// of it, against the chance the act has now. Asked of the page's own reading (PlayerFrame), never of the campaign.
export class TriedAgain {
  // Whether an act tried here has never come off, and may be led again.
  static worth(frame: PlayerFrame, place: string, command: string, act = this.act(frame, command)): boolean {
    return CompanyRecall.of(frame.campaign).missed(place, command,
      () => act && ChoiceWording.likelihood(frame.campaign, act));
  }
  // Whether it has never come off here, and is worth no other until something changes.
  static spent(frame: PlayerFrame, place: string, command: string, act = this.act(frame, command)): boolean {
    return CompanyRecall.of(frame.campaign).failing(place, command) && !this.worth(frame, place, command, act);
  }
  // That said of it, by its row's own words, with what would make it worth another.
  static said(frame: PlayerFrame, { act, label }: Spent): string {
    const row = this.act(frame, act);
    return row && ChoiceWording.likelihood(frame.campaign, row) === 0
      ? `${label}: that cannot come off as you are. It wants somebody along who does it better, or a tool for it.`
      : `${label}: that has failed twice. Try again after a night's sleep, or with somebody along who does it better.`;
  }
  // By its row here, else by its name: a try that stopped the aim at a place is asked of from elsewhere.
  private static act(frame: PlayerFrame, command: string): Operator | undefined {
    return frame.row(command)?.action ?? frame.campaign.operator(command);
  }
}
