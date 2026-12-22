import type { CampaignView } from '../campaign-view';
import { DangerSense } from './danger-sense';
import { Outmatched } from './outmatched';

export interface Ahead { verdicts: string[]; near: string[] }
// What is reckoned of fights while the player reads (OR-145 (b), OR-4540), a few fights at a time, by any client that
// has time between acts (the page's host: DangerAhead; the runner: Runner.idle): the verdicts an aim's giver may want
// (Outmatched.ahead), and the whole reckoning of a band a step on, which the screen of its room tells, or two, which
// the screen of the room between hears past its ways (DangerSense.near: coming to the barrow's mouth had reckoned the
// robbers in the next room at the step, a second of the player's time: OR-10391). The same fights, keyed and in their
// order, whenever they are played: what is told is the same whether they were reckoned ahead or at the act.
export class ReckonedAhead {
  static of(campaign: CampaignView, ways: 1 | 2 = 2): Ahead {
    return { verdicts: Outmatched.ahead(campaign), near: DangerSense.near(campaign, ways) };
  }
  // The next few fights of what is left to reckon, of one band (three: some ten milliseconds, all an input that comes
  // meanwhile waits); false once nothing is. A band all reckoned is let go
  // from what is left (nothing done between: ahead is one rest's).
  static next(campaign: CampaignView, ahead: Ahead, fights = 3): boolean {
    if (ahead.verdicts.some(b => DangerSense.advance(campaign, b) === undefined)) { return true; }
    while (ahead.near[0] && DangerSense.step(campaign, ahead.near[0], fights)) { ahead.near.shift(); }
    return ahead.near.length > 0;
  }
}
