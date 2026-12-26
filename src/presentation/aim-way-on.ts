import type { CampaignView } from '../campaign-view';
import { EntityIndex, ObservationText } from 'kyr-lang';
import { FictionalTime } from '../time/fictional-time';
import { Itineraries } from './itinerary';
import { KnownWays } from './known-ways';

// An aim whose place is known, no way there shut, and nothing offered here leads to it (AimAside.frontier): how far off
// it is and by where the way goes, or that no way there is known from here. "The way toward X is known, but nothing
// here goes on along it now" had been said for all of these: at the foot of a locked tower (WayShut), and in open
// country an hour and a half from the door.
export class AimWayOn {
  static said(campaign: CampaignView, to: string): string {
    const plan = Itineraries.plan(campaign, to), name = ObservationText.label(campaign.world, to);
    const upper = `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
    if (!plan?.legs.length) {
      return `You know of ${name}, and of no way there from here.`;
    }
    const first = ObservationText.label(campaign.world, plan.legs[0]!.to), on = plan.legs.length > 1;
    const far = `${this.time(plan.minutes)} from here${on ? `, by ${first}` : ''}`;
    return plan.toward ? `${upper} is somewhere in ${plan.toward}, ${far}.` : `${upper} is ${far}.`;
  }
  // Whether the company stands in the place its aim names already: no way there is to be told.
  static in(campaign: CampaignView, here: string, place: string): boolean {
    return KnownWays.within(EntityIndex.of(campaign.module.entities).byId, here, place);
  }
  // To the nearest ten minutes, as a walk is reckoned by those who take it.
  private static time(minutes: number): string {
    return minutes < 10 ? 'a few minutes' : FictionalTime.spoken(Math.round(minutes / FictionalTime.minutesPerTick));
  }
}
