import type { CampaignView } from '../campaign-view';
import { DangerSense } from './danger-sense';
import { Outmatched } from './outmatched';

// What is reckoned of fights while the player reads (OR-145 (b), OR-4540), a step at a time, by any client that has
// time between acts (the page's host: DangerAhead; the runner: Runner.idle): the verdicts an aim's giver may want
// (Outmatched.ahead), and the whole reckoning of a band a step on, which the screen of its room tells, or two, which
// the screen of the room between hears past its ways (DangerSense.near: coming to the barrow's mouth had reckoned the
// robbers in the next room at the step, a second of the player's time: OR-10391). The same fights, keyed and in their
// order, whenever they are played: what is told is the same whether they were reckoned ahead or at the act.
export class ReckonedAhead {
  // What a step may take, all that an input which comes meanwhile waits: a few fights, no more of them once this is
  // gone. Three fights whatever they took had been a step: 102 ms for a process's first, and 55 to 78 where a band is
  // first met (OR-12075: a way pressed on a life's second page waited 100 ms behind one).
  static readonly slice = 8;
  // Those left to a caller that takes them one by one, until there is nothing left to reckon (nothing done between:
  // they are one rest's). Who would fight, and where, is a step of its own: as long as a fight, for a band first met.
  static *steps(campaign: CampaignView, ways: 1 | 2 = 2): Generator<void> {
    for (const band of Outmatched.ahead(campaign)) {
      yield;
      while (DangerSense.advance(campaign, band) === undefined) { yield; }
    }
    for (const band of DangerSense.near(campaign, ways)) {
      yield;
      for (let fights = 0; !DangerSense.step(campaign, band, fights, this.slice); fights = 3) { yield; }
    }
  }
}
