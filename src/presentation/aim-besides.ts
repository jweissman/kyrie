import { Aspects } from './aspects';
import { LensKept } from './lens-kept';
import type { Promoted } from './glance-types';

// What leads besides the aim followed, while the aim waits or its ways lead nowhere: nothing of its own, but the way
// back from danger though the aim's way goes by it too, in no gold. Dropped with the aim's ways while the aim waited
// for its day, it had left the Rim Gauge with one row led, and that one brought three bailiffs on (owner10's
// commoner, OR-8125).
export class AimBesides {
  static of(acts: Promoted[]): Promoted[] {
    return acts.filter(a => (!a.continues || a.why === 'retreat') && !LensKept.continuing.includes(a.why))
      .map(a => a.continues ? this.plain(a) : a);
  }
  // An act no longer gold: not continuing, nor of the aim, nor is what it opens onto (the talk with Finnan, for the
  // work chalked on his board, while the page's step was to take the barrow up again).
  static plain(a: Promoted): Promoted {
    const inside = Aspects.ungilt(a.inside);
    const rest = { ...a, aspects: a.aspects.filter(x => x !== 'undertaking'), ...inside ? { inside } : {} };
    delete rest.continues;
    return rest;
  }
}
