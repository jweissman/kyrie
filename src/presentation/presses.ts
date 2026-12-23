import { Attest, type Reach } from './attest';
import type { Aspect, Glance, Promoted } from './glance-types';

// What an act led with promises, each a press to be made of it: the row pressed (command), the act it opens onto that
// bears the aspect (leaf; the row itself, where it opens onto none), what it is about, and where the mark is kept (its
// witness's reach, and legs: Attest). The engine says what is promised; who holds it to that (RunnerFidelity, the
// honesty census) only presses (OR-10741).
export interface Pressed { label: string; command: string; leaf?: string; subject?: string; aspect: Aspect;
  reach: Reach; legs?: number }

export class Presses {
  static of(glance: Glance, act: Promoted, aspects: readonly Aspect[]): Pressed[] {
    const w = Attest.witness(glance, act.choice);
    return aspects.map(aspect => ({ label: act.label, command: act.command!, aspect,
      leaf: act.inside?.find(i => i.aspects.includes(aspect))?.command ?? act.command!,
      ...act.subject ? { subject: act.subject } : {}, reach: w?.reach[aspect] ?? 'now',
      ...w?.legs ? { legs: w.legs } : {} }));
  }
}
