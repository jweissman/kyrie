import type { Screen } from './screen-types';
import type { Attending } from './attending';
import { SceneModel } from './scene';
import { Promotion, type Candidate, type Situation } from './promotion';
import type { Campaign } from '../campaign/campaign';
import type { Promoted } from './glance-types';
import { CompanyLodging } from './company-lodging';
import { AimContinuity } from './aim-continuity';

// What the place is like for choosing its leads (Glance.of): a threat here, a warning, the dark, the company's needs
// settled or open, someone down or dying (as Glance.of reads it of the campaign), an aim followed.
export class GlanceSituation {
  static of(screen: Screen, scene: ReturnType<typeof Attending.place>, needs: { settled: boolean; open: boolean },
    dying: boolean): Situation {
    return { threat: scene.subjects.some(x => SceneModel.threat(x)), warned: !!screen.warned,
      dark: !!screen.dark, settled: needs.settled, open: needs.open,
      down: screen.party.some(m => m.hp <= 0), dying,
      aimed: !!screen.aims?.some(a => a.followed) };
  }
  // Nothing led at all, everything here gone round (OR-417): the way toward the town, where the next true lead is.
  // And hurt in a town with still nothing led: a rest here, or the way out it came by (HurtRest).
  // Only where nothing within the hex leads at all (a site hexes off, the aim seen through), a way beyond it, which
  // every client draws as the map opened on it (DoableJourneys.mapped): never nothing.
  static fallback(campaign: Campaign, scopes: Candidate[][], needs: { hurt: Set<string>; settled: boolean },
    out?: Set<string>): Promoted[] {
    for (const scope of scopes) {
      const cands = scope.filter(c => !c.held);
      const home = AimContinuity.townward(campaign, { acts: [], cands, ...out ? { out } : {} });
      if (home.length) { return home; }
      const rest = CompanyLodging.rest(cands, needs, Promotion);
      if (rest.length) { return rest; }
    }
    return [];
  }
}
