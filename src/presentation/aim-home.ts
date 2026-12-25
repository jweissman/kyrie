import type { CampaignView } from '../campaign-view';
import type { Promoted, Why } from './glance-types';
import type { Candidate } from './promotion';
import { Promotion } from './promotion';
import { Guarded } from './guarded';
import { Knowing } from './knowing';
import { WayPast } from './way-past';

// The way home: toward the first town, where the notice, the help, the pay or the next lead is, as the page leads it
// when the aim has no step here (AimContinuity's).
export class AimHome {
  // The way toward the first town (else the nearest); or what was led, where there is none. Also where nothing at all
  // is led (see Glance): the next true lead, not nothing (OR-417). Its ground, not the workings under it: from the
  // ossuary, under the town and so within it, the nearest of the town had been the charnel passage next door. Led as
  // the way out (OR-411): somewhere true to go, where the notice, the pay owed or the next lead is, and said so by its
  // icon; plain, on thorn's walk the way back up had been one of the fifteen turns with nothing marked.
  static townward(campaign: CampaignView,
    at: { acts: Promoted[]; cands: Candidate[]; out?: ReadonlySet<string> }): Promoted[] {
    // Never a retreat drawn as worth a look (test/small/frontier): the way out of what the aim is about is led plain.
    const way = this.homeward(campaign, at.cands);
    const back = !!way && (way.whys.includes('retreat') || !!at.out?.has(way.exit ?? ''));
    return way ? [back ? Promotion.ledFor(way, 'way') : Promotion.wayOut(way)] : at.acts;
  }
  static homeward(campaign: CampaignView, cands: Candidate[]): Candidate | undefined {
    const here = Knowing.here(campaign), town = WayPast.townly(campaign);
    // In the town already, no way of it is the way to it (OR-2430: the green and the store had each led to the other).
    const first = here && !town(here) ? WayPast.first(campaign, here, town) : undefined;
    return first ? cands.find(c => !!c.exit && c.exit.endsWith(first)) : undefined;
  }
  // The way toward the town by a band met there that a company would likely beat, though one of them could fall in it,
  // before any way further in (DR-397): in the old workings of s4, the goblins seen in the drift, a mage and her
  // friends had been led from the crossing back to the stope three times over (OR-8125). Not for one alone.
  static past(campaign: CampaignView, nearer: Promoted[], cands: Candidate[]): Promoted | undefined {
    const further = new Set<Why>(['leads', 'onward', 'deeper', 'unvisited']);
    if (!nearer.every(a => further.has(a.why))) { return undefined; }
    const home = this.homeward(campaign, cands), here = home && Knowing.here(campaign);
    const to = here && WayPast.first(campaign, here, WayPast.townly(campaign));
    return to && Guarded.beyond(campaign, to) && !Guarded.dreaded(campaign, to) ? Promotion.wayOut(home) : undefined;
  }
}
