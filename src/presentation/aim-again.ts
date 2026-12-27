import { Counted } from '../counted';
import { EntityIndex } from 'kyr-lang';
import { AimAnswer, type Answer } from './aim-answer';
import { AimAside } from './aim-aside';
import type { AimCase } from './aim-case';
import { AimLeading } from './aim-lead';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { HandsSought } from './hands-sought';
import { HeldLead } from './held-lead';
import { Itineraries } from './itinerary';
import { Knowing } from './knowing';
import { Outmatched } from './outmatched';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { Undertakings } from './undertakings';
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
  // go asked more than they had (HandsSought.dear); none where it stands open. And whether one set aside waits on it
  // still: not once there is the coin (hired).
  static waited(campaign: AimCase['campaign']): Waited | undefined {
    const from = Knowing.here(campaign);
    if (!from || !AimAside.kept(campaign, from)) { return undefined; }
    const lead = AimLeading.at(campaign, { place: { id: from } });
    return { from, hands: campaign.readout.partyIds.length,
      ...lead && HandsSought.dear({ campaign }, from, lead) ? { dear: true } : {} };
  }
  static waits(campaign: AimCase['campaign'], id: string, was: Waited | undefined): boolean {
    return !!was && !!AimAside.kept(Undertakings.as(campaign, id), was.from) && !this.hired(campaign, id, was);
  }
  // Whoever would go along for it now, having asked more than they had when it was set aside: the coin earned since.
  static hired(campaign: AimCase['campaign'], id: string, was: Waited): { who: string; at: string } | undefined {
    const as = Undertakings.as(campaign, id), here = was.dear && Knowing.here(campaign);
    return here ? AimAside.help(as, AimLeading.stand(as, { place: { id: here } })) : undefined;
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
      ? `${open.charAt(0).toUpperCase()}${open.slice(1)} ${Counted.several(open) ? 'are' : 'is'} open to the company as it is`
      : 'What kept you from it is no longer more than the company can take';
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
