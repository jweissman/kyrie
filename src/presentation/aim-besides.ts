import { Aspects } from './aspects';
import { LensKept } from './lens-kept';
import type { Promoted, Why } from './glance-types';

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
  // A way on that asks before it is gone by, being a risk: no way back or out.
  static risks(a: Pick<Promoted, 'exit' | 'why' | 'marks'>): boolean {
    return !!a.exit && !this.leaving.has(a.why) && a.marks.some(m => !!m.ask);
  }
  private static readonly leaving: ReadonlySet<Why> = new Set(['retreat', 'out', 'way']);
  // Where the page says the aim's way (row) is at a risk, any other way at a risk after what is here at none: over a
  // mark to be made out in the stones, and a man to be got up, the first of a warrior's rows was the way into two
  // wraiths, no way of his aim's, and he and both his friends fell to them (first-hour, s0's warrior; OR-13097).
  static risksLast(acts: Promoted[], row: Pick<Promoted, 'choice'>): Promoted[] {
    const late = acts.filter(a => a.choice !== row.choice && this.risks(a)), rest = acts.filter(a => !late.includes(a));
    const at = rest.findLastIndex(a => a.choice !== row.choice && !this.leaving.has(a.why)) + 1;
    return [...rest.slice(0, at), ...late, ...rest.slice(at)];
  }
}
