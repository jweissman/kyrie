import type { CampaignView } from '../campaign-view';
import { type Objective, EntityIndex, Spatial } from 'kyr-lang';
import type { AimLead } from './aim-lead';
import { AimDue } from './aim-due';
import { AimTold } from './aim-told';
import { CompanySenses } from './company-senses';
import { Itineraries } from './itinerary';
import { KnownWays } from './known-ways';
import { AimWaits } from './aim-waits';
import type { Candidate } from './promotion';
import { Stakes } from './stakes';
import { Undertakings } from './undertakings';
import { VisitedPlaces } from './visited-places';

// What stands, said, where nothing offered acts on the aim's step (AimContinuity's last word), read of the lead that
// step is (OR-10378): the bar, the way known and not open from here, the way not known, the day it waits for, or who it
// waits for here.
export class AimFrontier {
  // Only where nothing the company knows bears on the aim: never where it knows a place the aim names (GoldBreach).
  static readonly unfound = 'Nothing here bears on your aim now: what it waits on is still to be found.';
  static said(campaign: CampaignView, here: string, lead: AimLead, tried: boolean): string {
    const byId = EntityIndex.of(campaign.module.entities).byId, bar = lead.next[0]!, name = byId.get(bar)?.name ?? bar;
    if (lead.source === 'barred') {
      return `${this.upper(name)} bars the way, and ${tried ? 'what opens it is still to be worked out' : 'nothing here opens it yet'}.`;
    }
    const def = Undertakings.followed(campaign), due = def && AimDue.said(campaign, def);
    if (lead.source !== 'toward') { return due ?? (def && this.idle(campaign, here, def)) ?? this.unfound; }
    // Known where a journey there is planned (OR-6020: said with Thea down, the way to Skelder Moor's gate planned), or
    // the company has been there; else, where no way it knows comes there, not.
    if (!Itineraries.plan(campaign, bar) && !this.been(campaign, bar)) {
      const at = AimTold.places(campaign, lead);
      if (at.some(id => AimTold.unknown(campaign, here, id))) {
        return `You do not know the way to ${CompanySenses.label(campaign, bar)} yet.`;
      }
      if (at[0] === bar && !byId.get(bar)?.space) { return due ?? this.unfound; }
    }
    return `The way toward ${name} is known, but nothing here goes on along it now.`;
  }
  private static been(campaign: CampaignView, place: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')].some(id => KnownWays.within(byId, id, place));
  }
  static risky(way: string): string { return `${way}: your aim's way, at a risk.`; }
  // The way on to the aim's step, but into a fight that could end the company, or with no coming back: that said, never
  // that the site is still to be explored.
  static on(cands: Candidate[], grave: string[], to: (c: Candidate) => boolean): string | undefined {
    const way = cands.find(c => c.kind === 'way' && to(c) && c.marks.some(m => grave.includes(m.kind)));
    return way && this.risky(way.label);
  }
  // At a place the aim names, with nothing to do for it: who it waits for there, else that nothing here will do now.
  static readonly idled = 'This is where your aim is, but nothing that would further it can be done here now.';
  private static idle(campaign: CampaignView, here: string, def: Objective): string | undefined {
    const away = AimWaits.away(campaign, def, here);
    if (away) { return `Your aim waits for ${CompanySenses.label(campaign, away)}, who is not here now.`; }
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const line = new Set(Spatial.ancestry(byId, here).map(e => e.id));
    return [...Stakes.named(campaign, def)].some(id => line.has(id)) ? this.idled : undefined;
  }
  private static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
}
