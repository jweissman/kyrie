import type { Campaign } from '../campaign/campaign';
import type { Screen } from './screen-types';
import { Promotion, type Candidate } from './promotion';
import type { Promoted } from './glance-types';
import type { Continuance } from './aim-continuity';
import { Undertakings } from './undertakings';

// Standing in the dark with a light carried and not lit, lighting it is the aim's step, gold: the way on is not seen
// until it is, so no lead is had there (the owner, 13 December, OR-8551: on tazegoze the deep's aim led down the stair
// from the stones, and at the stair, dark, nothing was gold, so the way back up was taken and the gold led down again,
// three times over). CompanyLight counts a light carried as light brought, lit or not; the screen's darkness (what
// the company sees) says whether to light it.
export class AimKindle {
  static readonly said = 'Your aim’s way goes on into the dark: light what you carry.';
  static led(campaign: Campaign, screen: Screen, at: { acts: Promoted[]; cands: readonly Candidate[] }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    // Where an aim is held and none followed (the gold that led down the stair was a held aim's): a followed aim's way
    // into the dark has its light gilded already, by the glance's reading (why 'dark': test/small/dark-first).
    const held = Undertakings.held(campaign).length > 0 && !Undertakings.followed(campaign);
    const light = held ? at.cands.find(c => c.kind === 'light' && !c.held) : undefined;
    if (!light || !screen.dark) { return undefined; }
    const rest = at.acts.filter(a => a.choice !== light.choice).map(a => AimKindle.plain(a));
    return { acts: Promotion.continued([Promotion.gild(light), ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: light.choice, said: AimKindle.said } };
  }
  // Not the aim's: its own undertaking's mark taken off (as AimContinuity's plain).
  private static plain(a: Promoted): Promoted {
    const rest = { ...a, aspects: a.aspects.filter(x => x !== 'undertaking') };
    delete rest.continues;
    return rest;
  }
}
