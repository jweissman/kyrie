import type { CampaignView, Foresight, LedAhead } from '../campaign-view';
import { DangerSense } from './danger-sense';
import { JourneyLaid } from './journey-laid';
import { Knowing } from './knowing';
import { LedUnchosen } from './led-unchosen';
import { Outmatched } from './outmatched';
import { PlayerView } from './player-view';
import { Tending } from './tending';
import type { Weighs } from './weighed';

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
  // after: the company as an act here would leave it, for a caller that has that read too (StandingAhead).
  static *steps(campaign: CampaignView,
    after?: (campaign: CampaignView, of: Foresight) => Iterable<CampaignView | undefined>): Generator<void> {
    for (const band of Outmatched.ahead(campaign)) {
      yield;
      while (DangerSense.advance(campaign, band) === undefined) { yield; }
    }
    for (const band of DangerSense.near(campaign, 2)) { yield* this.weighed(campaign, band); }
    if (!after) { return; }
    yield;
    const led = this.led(campaign);
    yield;
    for (const left of after(campaign, { led, lasting: this.lasting })) {
      yield;
      if (left) { yield* this.asked(campaign, left); yield* this.about(campaign, left); }
    }
  }
  private static lasting(this: void, spell: string): boolean { return !!Tending.ward(spell); }
  // What the page last shown led with: a way somewhere, however it is gone, and how long it takes, or an act.
  private static led(campaign: CampaignView): LedAhead[] {
    return [...LedUnchosen.remembered(campaign)?.shown ?? []].flatMap(row => this.leads(campaign, row) ?? []);
  }
  private static leads(campaign: CampaignView, row: string): LedAhead | undefined {
    const way = /^to:(.+)$/.exec(row)?.[1], laid = way ? JourneyLaid.of({ campaign }, way) : undefined;
    if (way) { return laid && { to: laid.legs.at(-1)?.to, minutes: laid.minutes }; }
    const act = this.act(campaign, row);
    return act && { act };
  }
  // A row that is no act of the world's (an aim taken up) leaves the company as it is.
  private static act(campaign: CampaignView, row: string) {
    try { return campaign.operator(PlayerView.resolve(campaign, row)); } catch { return undefined; }
  }
  // While a fight waits on the player, and could end with their next blow: what the page after it will ask, of the
  // company as it would come out (OR-13131): the bands about where it stands, and all that the pages before it asked.
  // left: that company, once the fight is near its end (StandingAhead.won).
  static *won(campaign: CampaignView, left: () => CampaignView | undefined): Generator<void> {
    const after = left();
    if (!after) { return; }
    for (const band of DangerSense.near(after, 2)) { yield* this.weighed(after, band); }
    yield* this.asked(campaign, after);
  }
  // What the pages have lately asked of fights, of a company that would stand otherwise.
  private static *asked(campaign: CampaignView, after: CampaignView): Generator<void> {
    for (const at of DangerSense.askedLately(campaign)) { yield* this.weighed(after, at); }
  }
  // And of the bands a step on from another place it would come to, whether the page there may lead in among them: it
  // asks that first of all, of bands no page before it need have asked of (OR-13454).
  private static *about(campaign: CampaignView, after: CampaignView): Generator<void> {
    if (Knowing.here(after) === Knowing.here(campaign)) { return; }
    for (const group of DangerSense.near(after)) {
      yield* this.weighed(after, { of: 'doubted', group }); yield* this.weighed(after, { of: 'asks', group });
    }
  }
  private static *weighed(campaign: CampaignView, at: string | Weighs): Generator<void> {
    yield;
    for (let fights = 0; !DangerSense.step(campaign, at, fights, this.slice); fights = 3) { yield; }
  }
}
