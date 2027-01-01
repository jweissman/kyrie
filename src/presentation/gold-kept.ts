import type { Aimed } from './aim-answer';
import type { Promoted } from './glance-types';
import { Promotion } from './promotion';

// The aim's step among the four still, where a pass has put one row in another's place (DR-010: the gold stays
// continuous to its destination). A town's own needs come before its aim, and whoever owes the company something is led
// to as the act itself: where that act is the aim's too, the talk it was gold in is not led beside it, and the page had
// then named as its step a row that it did not draw (OR-14275: kite's warrior, home to tell Sable of the hounds).
export class GoldKept {
  // What a row does, and a talk, what it is led for: the aim's own within it, before the first.
  static doing(a: Promoted): string[] {
    const inside = a.inside?.filter(i => !i.borne) ?? [];
    const led = inside.find(i => i.aspects.includes('undertaking')) ?? (a.continues ? undefined : inside[0]);
    return [a.choice, a.command, led?.command].filter(k => k !== undefined);
  }
  // The acts a pass has made of the leads: the row that does the step's own act is the step, as gold as that was; with
  // none that does, the step is put back, in the place of the last where the four are full.
  static over<L extends Aimed>(leads: L, acts: Promoted[]): L {
    const { continuance: on } = leads, at = on && 'witness' in on ? on.witness : undefined;
    const step = at && !acts.some(a => a.choice === at) ? leads.acts.find(a => a.choice === at) : undefined;
    if (!step || !on) { return { ...leads, acts }; }
    const does = new Set(this.doing(step)), same = acts.find(a => this.doing(a).some(k => does.has(k)));
    if (!same) { return { ...leads, acts: [...acts.slice(0, Promotion.all - 1), step] }; }
    return { ...leads, acts: acts.map(a => a === same && step.continues ? this.gold(a) : a),
      continuance: { ...on, witness: same.choice } };
  }
  private static gold(a: Promoted): Promoted {
    return { ...a, continues: true, aspects: [...new Set(['undertaking' as const, ...a.aspects])] };
  }
}
