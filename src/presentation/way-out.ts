import type { CampaignView } from '../campaign-view';
import { Itineraries } from './itinerary';
import { KnownWays, type Over, type Way } from './known-ways';

// The way out of where the company is enclosed (a site, a building, under the ground), whole. Only by ways it can take:
// a thief with no rope, a band come in behind her, had been led to walk out up the king's chimney, quicker than the
// rooms she came by, and refused at its foot three times running (OR-12212).
export class WayOut {
  // By the open ways, else by one whose first step is open to it; never one there is no coming back by, which a
  // journey stops before (OR-11321: the ore pass, led four times). None where nothing it can take goes out.
  static of(campaign: CampaignView, here: string): Way | undefined {
    if (this.outside(campaign, here)) { return undefined; }
    return KnownWays.way(campaign, here, this.outside.bind(this, campaign), { clear: true, back: true })
      ?? KnownWays.way(campaign, here, this.outside.bind(this, campaign), { ...this.takes(campaign), back: true });
  }
  // Ways the company can set out by though none there is clear: the first step open to it, and none after it that
  // wants a thing it has not got.
  static takes(campaign: CampaignView): Over {
    return { able: true, first: this.steps(campaign, campaign.world.one('at', campaign.playerActor!) ?? '', 'open') };
  }
  // The first step of the way out from here that the company would have if it had what that step wants, where it can
  // take no other: what it wants is said (Threshold).
  static wanting(campaign: CampaignView, here: string): string | undefined {
    if (this.outside(campaign, here) || this.of(campaign, here)) { return undefined; }
    return KnownWays.first(campaign, here, this.outside.bind(this, campaign),
      { first: this.steps(campaign, here, 'needs') });
  }
  private static steps(campaign: CampaignView, here: string, status: 'open' | 'needs'): ReadonlySet<string> {
    return new Set((KnownWays.graph(campaign).get(here) ?? []).flatMap(w => w.status === status ? [w.to] : []));
  }
  private static outside(campaign: CampaignView, id: string): boolean { return !Itineraries.enclosed(campaign, id); }
}
