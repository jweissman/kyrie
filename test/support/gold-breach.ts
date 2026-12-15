import { Undertakings } from '../../src/presentation/undertakings';
import type { Glance } from '../../src/presentation/glance-types';
import type { Screen } from '../../src/presentation/screen-types';
import { AimCare } from '../../src/presentation/aim-care';
import type { Campaign } from '../../src/campaign/campaign';

// The gold's contract read at one turn, apart from GoldRounds (which begins whole lives), so that a fragment's spec on
// a declared horizon reads it at every move (the hole's knot, OR-7913).
export class GoldBreach {
  // The gold's contract at a turn (OR-8752; the owner's reframe of 19 December): with an aim followed, exactly one of
  // a witnessed gold step (step, gilded: its row drawn, and the one gold), a grave but led step (led: its row drawn,
  // and no gold), or a stated frontier (said); with none followed, none, but where one of the company is down, whose
  // care is gold aim or none (AimContinuity.unaimed, the lead's ruling of 2 December), or an aim is held, whose light
  // in the dark is (AimKindle, OR-8551). What breaks it, else nothing.
  static of(c: Campaign, g: Glance, screen: Screen): string | undefined {
    const k = g.continuance, followed = Undertakings.followed(c), gold = g.acts.filter(a => a.continues);
    const drawn = k && 'witness' in k && g.acts.some(a => a.choice === k.witness);
    const owed = Undertakings.held(c).length > 0 || AimCare.down(c, screen).length > 0;
    if (!followed) { return k && !owed ? `no aim followed nor held, yet ${k.kind}` : undefined; }
    if (!k) { return `${followed.id} followed, and no step, lead nor frontier`; }
    if (k.kind === 'frontier') { return k.said?.trim() ? undefined : 'a frontier that says nothing'; }
    if (!drawn) { return `${k.kind} by ${k.witness}, which is not drawn`; }
    if (k.kind === 'led') { return gold.length ? `led by ${k.witness}, yet ${gold.length} gold` : undefined; }
    return gold.length === 1 && gold[0]!.choice === k.witness ? undefined
      : `${k.kind} by ${k.witness}, gold ${gold.map(a => a.choice).join(', ') || 'none'}`;
  }
}
