import type { Screen } from './screen-types';
import type { Reading } from './affordances';
import type { Attending } from './attending';
import { SceneModel } from './scene';
import { Promotion, type Candidate, type Situation } from './promotion';
import type { Promoted } from './glance-types';
import { LensKept } from './lens-kept';
import { Outing, type Turning } from './outing';
import { Conditions as ConditionSense } from '../ports/conditions';

// What the place is like for choosing its leads (Glance.of): a threat here, a warning, the dark, the company's needs
// settled or open, someone down or dying (as Glance.of reads it of the campaign), an aim followed.
export class GlanceSituation {
  static of(screen: Screen, scene: ReturnType<typeof Attending.place>, needs: Pick<Reading['needs'], 'settled' | 'open' | 'past' | 'dies'>,
    dying: boolean): Situation {
    return { threat: scene.subjects.some(x => SceneModel.threat(x)), warned: !!screen.warned,
      dark: !!screen.dark && !needs.dies, settled: needs.settled, open: needs.open,
      down: screen.party.some(m => m.hp <= 0 && !ConditionSense.dead(m.conditions)), dying,
      aimed: !!screen.aims?.some(a => a.followed), ...needs.past ? { past: needs.past } : {} };
  }
  // Nothing led at all, everything here gone round (OR-417): the way toward the town, where the next true lead is.
  // And hurt, with still nothing led: what mends them (Outing), or the way out it came by.
  // Only where nothing within the hex leads at all (a site hexes off, the aim seen through), a way beyond it, which
  // every client draws as the map opened on it (DoableJourneys.mapped): never nothing.
  // And where the aim followed waits, its own ways, led by nothing (AimContinuity.besides), had held the two places the
  // four have for ways: what the place has besides them leads (a mage in Quillet, her aim's fight beyond her: the way
  // home and the way to the barrow taken off, and the cottage and the green never led: the-first-level-led-on).
  static fallback(scopes: Candidate[][],
    at: { leadable: Candidate[]; s: Situation; turn?: Turning | undefined },
    townward: (cands: Candidate[]) => Promoted[]): Promoted[] {
    for (const scope of scopes) {
      const cands = scope.filter(c => !c.held);
      const home = townward(cands);
      if (home.length) { return home; }
      const mend = at.turn && (at.turn.act ?? cands.find(c => !c.barred && !!c.exit && c.kind === 'way'));
      if (mend) { return [Outing.row(mend)]; }
    }
    return Promotion.pick(at.leadable.filter(c => !c.whys.some(w => LensKept.continuing.includes(w))), at.s)
      .filter(a => a.why !== 'way');
  }
}
