import { EntityIndex, ObservationText } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { type WayInfo, WayBars } from '../process';
import { KnownWays, type Leg } from './known-ways';

// The way the company knows toward a place, shut now where it opens only while something is so (WayBars.closed), and
// why, in its author's words. One reading, wherever along the way it is shut: the road into Grovewatch had said
// "Morrow keeps the ford gate by day", and the market-place one way back, that nothing went on along it, with no
// word of why nor of where (OR-10860). Or shut by what stands in it (a locked door), where no other way there is known.
export class WayShut {
  static said(campaign: CampaignView, here: string, to: ReadonlySet<string>): string | undefined {
    const there = this.lies.bind(this, campaign, to), ways = KnownWays.graph(campaign, false, false, true);
    const legs = KnownWays.way(campaign, here, there, { barred: true })?.legs ?? [];
    const leg = legs.find(l => WayBars.closed(campaign, l.passage))
      ?? (KnownWays.way(campaign, here, there) ? undefined : legs.find(l => this.why(ways, l)));
    const said = leg && this.why(ways, leg), end = legs.at(-1)?.to;
    return said && end ? `The way toward ${ObservationText.label(campaign.world, end)} is shut now. ${said}` : undefined;
  }
  private static lies(campaign: CampaignView, to: ReadonlySet<string>, id: string): boolean {
    const { byId } = EntityIndex.of(campaign.module.entities);
    return [...to].some(t => KnownWays.within(byId, id, t));
  }
  private static why(ways: ReadonlyMap<string, readonly WayInfo[]>, leg: Leg): string | undefined {
    return ways.get(leg.from)?.find(w => w.passage === leg.passage)?.reason;
  }
}
