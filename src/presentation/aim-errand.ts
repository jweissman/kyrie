import type { Aimed } from './aim-answer';
import { AimStride } from './aim-stride';
import type { Promoted } from './glance-types';
import type { Candidate, Kind } from './promotion';
import type { Screen } from './screen-types';

// An errand the aim is on: what for, whom it goes to, the choices that act on it, and the places along the way there.
export interface Errand {
  what: string; next: readonly string[]; acting: ReadonlySet<string>; along: ReadonlySet<string>;
}

// The gold sent toward whoever sells what the aim wants first says so on every row it goes by, until that is had: "To
// Caillech's store, for a crowbar", and there "Talk to Caillech about a crowbar", as a way to a bed says the bed
// (DailyNeeds). Said once, at the door that wanted it, it was the aim alone on every page after ("Your aim: Find your
// sister"), and why the gold went to a shop was the player's to remember (OR-12987).
export class AimErrand {
  static said(screen: Screen, cands: readonly Candidate[], led: Aimed, errand: Errand | undefined): Aimed {
    if (!errand) { return led; }
    const toward = this.toward(screen, cands, errand);
    return { ...led, acts: led.acts.map(a => this.worded(a, toward.get(a.choice), errand.what)) };
  }
  private static worded(a: Promoted, kind: Kind | undefined, what: string): Promoted {
    return !kind || !a.continues || a.want ? a
      : { ...a, want: 'errand', label: `${a.label}${kind === 'talk' ? ' about' : ', for'} ${what}` };
  }
  // The rows that go to them, by what they are: a talk with them, though what they have just asked is answered first
  // (AimLed.owed); the first of the way there, or a walk along it (AimStride). Never a way to a bed, or to help.
  private static toward(screen: Screen, cands: readonly Candidate[], { next, acting, along }: Errand):
    Map<string, Kind> {
    return new Map(cands.filter(c => c.kind === 'talk' ? next.includes(c.subject ?? '')
      : ['way', 'travel'].includes(c.kind) && (acting.has(c.choice) || along.has(AimStride.to(screen, c) ?? '')))
      .map(c => [c.choice, c.kind]));
  }
}
