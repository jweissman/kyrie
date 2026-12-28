import type { CampaignView } from '../campaign-view';
import { WayBars } from '../process';
import { FictionalTime } from '../time';
import type { AimLead } from './aim-lead';
import { CompanySenses } from './company-senses';
import { KnownWays } from './known-ways';
import { PlayerRevision } from './player-revision';
import { VisitedPlaces } from './visited-places';

// A stretch of the way on that is shut now and that the company can have open (WayClears): what of its works is still
// to be seen to, and where it stands; or, all of it going, the hour at which it will be open.
export interface Cleared { from: string; to: string; thing?: string; at?: string; opens?: number }
// A level under water, the wheel that drains it two rooms off and the company at the edge of it (OR-13050): the works
// are the aim's step, the first of them not yet going; and then the wait. Only works that stand where the company has
// been, that it can work and can go to: of any other it is said that what opens the way is still to be found
// (SiteRest.seen).
export class AimClears {
  // The first stretch of a way that is shut so, by the places on it after here; none where something else shuts it.
  static of(campaign: CampaignView, here: string, legs: readonly string[]): Cleared | undefined {
    return PlayerRevision.once({ campaign }, `clears|${here}|${legs.join()}`, () => this.read(campaign, here, legs));
  }
  private static read(campaign: CampaignView, here: string, legs: readonly string[]): Cleared | undefined {
    let from = here;
    for (const to of legs) {
      const way = KnownWays.stand(campaign, from).ways.find(w => w.to === to);
      if (way?.barred) { return way.bars || way.guarded ? undefined : this.shut(campaign, here, { from, to }); }
      from = to;
    }
    return undefined;
  }
  private static shut(campaign: CampaignView, here: string, leg: Cleared): Cleared | undefined {
    const { idle, opens } = WayBars.clearing(campaign, leg.from, leg.to) ?? {};
    if (opens !== undefined) { return { ...leg, opens }; }
    // The nearest first, so that no room with something of it to be seen to is gone through and come back to.
    const works = (idle ?? []).map(x => ({ ...leg, ...x, far: this.far(campaign, here, x) }));
    const near = works.toSorted((a, b) => a.far - b.far)[0];
    return near && works.every(x => x.far < Infinity) ? { ...leg, thing: near.thing, at: near.at! } : undefined;
  }
  // How many rooms off a thing is that the company could see to now; endless where it could not.
  private static far(campaign: CampaignView, here: string, { thing, at }: { thing: string; at?: string }): number {
    const party = campaign.playerActor ?? 'party';
    if (!at || !VisitedPlaces.of(campaign, party).has(at) || !WayBars.opening(campaign, party, thing)?.able) {
      return Infinity;
    }
    return at === here ? 0 : KnownWays.way(campaign, here, id => id === at, { able: true })?.legs.length ?? Infinity;
  }
  // The aim's step on such a way: to its works and what is worked there, else on toward it.
  static lead(campaign: CampaignView, here: string, aim: string, legs: readonly string[]): AimLead | undefined {
    const clears = this.of(campaign, here, legs);
    return !clears ? undefined : !clears.thing ? { aim, source: 'deeper', next: [legs[0]!], clears }
      : clears.at === here ? { aim, source: 'barred', next: [clears.thing], clears }
        : { aim, source: 'toward', next: [clears.at!], clears };
  }
  // The same of a lead to one place, where no way there is open.
  static led(campaign: CampaignView, here: string, lead: AimLead): AimLead {
    const [to] = lead.next;
    if (lead.clears || !to || to === here || !['toward', 'beyond', 'deeper'].includes(lead.source)
      || KnownWays.way(campaign, here, id => id === to, { able: true })) { return lead; }
    const legs = KnownWays.way(campaign, here, id => id === to, { barred: true })?.legs.map(l => l.to) ?? [];
    return this.lead(campaign, here, lead.aim, legs) ?? lead;
  }
  // Said: what is to be seen to; or when it will be open. The place it starts from says what shuts it (Threshold).
  static said(campaign: CampaignView, here: string, { to, thing, at, opens }: Cleared): string {
    const name = CompanySenses.label.bind(CompanySenses, campaign);
    return opens !== undefined
      ? `The way on, to ${name(to)}, will be open in ${FictionalTime.spoken(opens - campaign.elapsed)}.`
      : `To clear the way to ${name(to)}, see to ${name(thing!)}${at === here ? '' : `, at ${name(at!)}`}.`;
  }
}
