import type { CampaignView } from '../campaign-view';
import { DangerSense } from './danger-sense';
import { Outmatched } from './outmatched';

export interface Ahead { verdicts: string[]; near: string[] }
// What is reckoned of fights while the player reads (OR-145 (b), OR-4540), one fight at a time, by any client that has
// time between acts (the page's host: DangerAhead; the runner: Runner.idle): the verdicts an aim's giver may want
// (Outmatched.ahead), and the whole reckoning of a band a step on, which the screen of its room tells
// (DangerSense.near). The same fights, keyed and in their order, whenever they are played: what is told is the same
// whether they were reckoned ahead or at the act.
export class ReckonedAhead {
  static of(campaign: CampaignView): Ahead {
    return { verdicts: Outmatched.ahead(campaign), near: DangerSense.near(campaign) };
  }
  // One fight of what is left to reckon; false once nothing is.
  static next(campaign: CampaignView, ahead: Ahead): boolean {
    return ahead.verdicts.some(b => DangerSense.advance(campaign, b) === undefined)
      || ahead.near.some(b => !DangerSense.step(campaign, b));
  }
}
