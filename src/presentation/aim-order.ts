import type { Answer } from './aim-answer';
import { AimBarred } from './aim-barred';
import type { AimCase } from './aim-case';
import { AimChain } from './aim-chain';
import { AimCold } from './aim-cold';
import { AimGold } from './aim-gold';
import { AimLed } from './aim-led';
import { AimNeeds } from './aim-needs';
import { AimShutNow } from './aim-shut-now';
import { NightAhead } from './night-ahead';

// A rule of the aim's order: its name, and its answer where the case is one of its own.
export interface AimRule { readonly name: string; of(c: AimCase): Answer | undefined }

// The order in which it is asked how the aim followed goes on from here, and the one place that order is said: the
// first rule with an answer gives it (DR-429; the owner's hotspots, 25 December). The rules had been the branches of
// four methods of AimContinuity, a new one put in by hand among them for each fault found, a hundred and ten times in
// a month. A rule reads the case (AimCase) and answers (AimAnswer); it knows none of the others. Two that would both
// answer are settled here, by which stands first; a new one is a name here and a small spec of its own.
// Which of them ever answer, and how often: scripts/watched.ts.
export class AimOrder {
  static readonly rules: readonly AimRule[] = [
    // What the company needs first: a threat here, one of it down, a rest, help, light, a toll. Or all there is to do
    // here is to end it, one way or another.
    // The company sound, an aim set aside that waits on it no longer, before the needs of the one taken up meanwhile.
    ...this.of(AimNeeds, 'threat', 'down', 'weary', 'hungry', 'kindle', 'grown', 'full', 'again', 'help', 'aside', 'light',
      'met', 'waits',
      // Short of coin, with something carried that would fetch it in this town.
      'laden'),
    // At a way on that will be open in a while: waited for.
    ...this.of(AimShutNow, 'wait'),
    ...this.of(AimLed, 'forked'),
    // What stands in its way.
    ...this.of(AimBarred, 'foe', 'guard', 'shut', 'dear', 'spent', 'far'), ...this.of(AimChain, 'lacking'),
    ...this.of(AimNeeds, 'unmet'),
    // The gold the glance's own reading gave: the step, or taken off and the case asked again.
    ...this.of(AimGold, 'here', 'mapless', 'step', 'misplaced'),
  ];
  // With none of them the step, what the lead makes of the rows; the last always answers.
  static readonly led: readonly AimRule[] = [...this.of(AimLed, 'deeper', 'unseeing', 'safe', 'grave', 'within', 'ended',
    'retry', 'owed'), ...this.of(AimCold, 'cold'), ...this.of(AimLed, 'held', 'stands')];
  // Whatever they answer, hurt, what mends the company comes before a way on, or where there is none (Outing): s0's
  // warrior, at six of fourteen at the foot of the stair, her aim's way beyond her, was led on into the hall of the
  // bones, and all three fell. Not before these, which are of its care themselves, or which will not wait.
  static readonly urgent: ReadonlySet<string> = new Set(['threat', 'down', 'weary']);
  static answer(c: AimCase): Answer { return NightAhead.told(c, AimShutNow.told(c, this.answered(c))); }
  private static answered(c: AimCase): Answer {
    for (const { name, of } of [...this.rules, ...this.led]) {
      const answer = of(c);
      if (answer) { return 'again' in answer || this.urgent.has(name) ? answer : AimNeeds.hurt(c, answer.acts) ?? answer; }
    }
    throw new Error('The last rule of the aim\'s order always answers');
  }
  // The rules a class keeps, each by its method's name.
  private static of<K extends string>(kept: Record<K, AimRule['of']>, ...names: K[]): AimRule[] {
    return names.map(name => ({ name, of: kept[name].bind(kept) }));
  }
}
