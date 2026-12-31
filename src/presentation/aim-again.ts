import { Counted } from '../counted';
import type { Hand } from '../process';
import { EntityIndex } from 'kyr-lang';
import { AimAnswer, type Answer } from './aim-answer';
import { AimAside } from './aim-aside';
import type { AimCase } from './aim-case';
import { AimLeading } from './aim-lead';
import { AimLeads } from './aim-leads';
import { CompanyRecall } from './company-recall';
import { CompanySaid } from './company-said';
import { CompanySenses } from './company-senses';
import { Guarded } from './guarded';
import { HandsSought } from './hands-sought';
import { HeldLead } from './held-lead';
import { Itineraries } from './itinerary';
import { Knowing } from './knowing';
import { LedAgain } from './led-again';
import { Outmatched } from './outmatched';
import { PlayerFrame } from './player-frame';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { TriedAgain } from './tried-again';
import { Undertakings } from './undertakings';
import { WaysOfAim } from './ways-of-aim';
import { Words } from './words';

type Waited = NonNullable<NonNullable<AimCase['campaign']['following']>['waited']>[string];
// An aim set aside because it waited on more than the company was, more hands or more seasoning, is come back to once
// it waits on them no longer (OR-11543). Fourteen led lives of twenty had set the undertaking they chose aside for
// other work, and three came back to it: a warrior of s0 with Thea beside her from her twenty-seventh move followed it
// again at her ninety-eighth, when nothing else led.
// What it waited on is reckoned where the page said so, wherever the company now stands (AimAside.kept), of the company
// as it is now: standing in the taproom, the barrow's crown had seemed to wait on nothing.
export class AimAgain {
  // What the aim followed waits on as it is set aside, from here, how many the company were, and whether whoever would
  // go asked more than they had (HandsSought.waits); none where it stands open. And whether one set aside waits on it
  // still: not once there is the coin (hired). Or from further on, where the page said so: told at the bridge, out of
  // the toll-house, that his aim waited on the rats in its warehouse, a thief took up other work there, and was never
  // led back, with nothing kept of what it had waited on (OR-13149).
  static waited(campaign: AimCase['campaign']): Waited | undefined {
    const here = Knowing.here(campaign), kept = here && AimAside.kept(campaign, here);
    const from = kept ? here : here && WaysOfAim.halt(campaign, here), hands = campaign.readout.partyIds.length;
    const by = kept || (from && AimAside.kept(campaign, from));
    if (from && by) {
      const room = by.room && Guarded.beyond(campaign, by.room) ? { room: by.room } : {};
      return { from, hands, ...HandsSought.waits({ campaign }, from) ? { dear: true } : {}, ...room };
    }
    const tried = here && this.spent(campaign, here), on = tried ? { from: here, tried } : LedAgain.of(campaign).spent;
    return on && { ...on, hands };
  }
  // The act of the aim followed that is here, and has failed until it is worth no other try as things stand
  // (TriedAgain): what the aim waits on then is a night, or somebody who does it better (OR-13212).
  static spent(campaign: AimCase['campaign'], here: string): Waited['tried'] {
    const { rows } = PlayerFrame.of(campaign), aims = AimLeads.advances(campaign, rows);
    const frame = PlayerFrame.of(campaign);
    const row = rows.find(r => aims.has(r.choice.id) && TriedAgain.spent(frame, here, r.action.id, r.action));
    return row && { act: row.action.id, label: row.choice.name.split(' · ')[0]! };
  }
  // Nor on a keeper beaten since, or beyond the company no more, whatever is met further in: the eels of the gate-hall
  // felled, a sister was walked to for sixty pages as an aim set aside, for what stood at the foot of the stair past
  // them, and the way down to her was no row of the page (the fourteenth impatient play: OR-13684).
  static waits(campaign: AimCase['campaign'], id: string, was: Waited | undefined): boolean {
    if (was?.tried) { return TriedAgain.spent(PlayerFrame.of(campaign), was.from, was.tried.act); }
    if (was?.room && !Guarded.beyond(campaign, was.room)) { return false; }
    return !!was && !!AimAside.kept(Undertakings.as(campaign, id), was.from) && !this.hired(campaign, id, was);
  }
  // Whoever would go along for it now, having asked more than they had when it was set aside: the coin earned since.
  static hired(campaign: AimCase['campaign'], id: string, was: Waited): Hand | undefined {
    const here = was.dear && Knowing.here(campaign);
    const hand = here ? Outmatched.recourse(Undertakings.as(campaign, id), here)?.hand : undefined;
    return hand && !hand.gone && (hand.at === here || hand.by) ? hand : undefined;
  }
  // The one last set aside that waits no longer and has a step to take now, before the step of the aim followed
  // meanwhile, and why. Taken up by the player's own press (HeldActs.follow), never for them.
  static led({ campaign, screen, acts }: AimCase): Answer | undefined {
    const { aside = [], waited = {} } = campaign.following ?? {};
    for (const id of aside.toReversed()) {
      const was = waited[id], over = was && !this.waits(campaign, id, was);
      const help = over ? this.hired(campaign, id, was) : undefined;
      const row = over && (help || !this.cut(campaign, screen.place.id, id))
        ? HeldLead.taking(campaign, screen, id) : undefined;
      if (row && was!.tried) {
        return AimAnswer.taking(row, acts, `${was!.tried.label}: that is worth another try now.`);
      }
      if (row) {
        const why = help ? this.beside(campaign, help) : this.why(campaign.readout.partyIds.length, was!.hands,
          this.open(Undertakings.as(campaign, id), was!.from));
        return AimAnswer.taking(row, acts, `${why}: ${this.named(campaign, id)} can be tried again.`);
      }
    }
    return undefined;
  }
  private static beside(campaign: AimCase['campaign'], { who, at }: { who: string; at: string }): string {
    return `${Words.upper(Outmatched.called(campaign, who))}, at ${CompanySenses.label(campaign, at)}, would go with you now`;
  }
  // Whether no way the company knows comes from here to where it goes: shut in the Lull's dark, a life was led to take
  // up the barrow again, a country off, and told then that there was no way there from here (OR-12489).
  private static cut(campaign: AimCase['campaign'], here: string, id: string): boolean {
    const to = AimAside.whither(Undertakings.as(campaign, id));
    return !!to && to !== here && !Itineraries.plan(campaign, to)?.legs.length;
  }
  private static readonly counted = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
  private static why(now: number, were: number, open: string | undefined): string {
    return now > were ? `There are ${this.counted[now] ?? now} of you now` : open
      ? `${Words.upper(open)} ${Counted.several(open) ? 'are' : 'is'} open to ${CompanySaid.asIs(now === 1)}`
      : `What kept you from it is no longer ${CompanySaid.more(now === 1)}`;
  }
  // The first room of its site not yet seen that it could go to now, by name. "What kept you from it is no longer more
  // than the company can take" had sent a life of two back down for one culvert left unseen, all that had kept them
  // still where it was (OR-12508).
  private static open(campaign: AimCase['campaign'], from: string): string | undefined {
    const to = AimLeading.of(campaign, AimLeading.stand(campaign, { place: { id: from } }))?.next[0];
    const { byId } = EntityIndex.of(campaign.module.entities), at = to && (CompanyRecall.where(campaign, to) ?? to);
    const site = at && (byId.get(at)?.space?.kind === 'site' ? at : SiteOutsides.siteOf(byId, at));
    const room = site && SiteRest.way({ campaign }, from, site)?.at(-1);
    return room ? CompanySenses.label(campaign, room) : undefined;
  }
  // The site the aim goes into, or the place its next step is at, by name.
  private static named(campaign: AimCase['campaign'], id: string): string {
    const place = AimAside.whither(Undertakings.as(campaign, id)), { byId } = EntityIndex.of(campaign.module.entities);
    const site = place && SiteOutsides.siteOf(byId, place);
    return byId.get(site ?? place ?? '')?.name ?? 'what you set aside';
  }
}
