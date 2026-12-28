import { AimContinuity, type Continuance } from './aim-continuity';
import type { Promoted } from './glance-types';
import { Guarded } from './guarded';

// What the page says where the gold stops (OR-8094; the gold's contract: never a stop without a word).
export class GoldSaid {
  // A frontier stops the gold: what stands is drawn (Glance's need), never a stop without a word (impatient-presser
  // -v3-3, P107: at the ore bin nothing gold and nothing said, the frontier's words kept in the engine alone). Not the
  // aim held and unfollowed, whose own row ("take it up as your aim") says it.
  // So where the aim's way on is a row at a risk (AimAside.led), which is never gold: that it is that row. A plate gone
  // over at a cost had stood plain among finds and ways, and nothing on the page said it was the aim's (OR-13143).
  static stops(k: Continuance): boolean {
    return (k.kind === 'frontier' || (k.kind === 'led' && !!k.said?.startsWith(Guarded.on)))
      && !!k.said?.trim() && k.said !== AimContinuity.unfollowed;
  }
  // What of the continuance the page draws among the needs: its words where they are a need, help, or a stop; and
  // with nothing led at all and nothing said, that it is so (the warrior's walk of talirawe, no aim held, every way
  // from the spring's head gone and come back by, had stood with nothing led and nothing said).
  // past: what the way led by goes in among, where it is the only one (WayPast), said once.
  static drawn(k: Continuance | undefined, helped: boolean, acts: readonly Promoted[], past?: string): string[] {
    const said = k && 'said' in k && k.said && ((('need' in k) && k.need) || helped || this.stops(k)) ? [k.said] : [];
    return [...said, ...past && !said.includes(past) ? [past] : [], ...!acts.length && !k ? [this.quiet] : []];
  }
  static readonly quiet = 'Nothing here leads on that has not been tried: what is left is yours to choose.';
}
