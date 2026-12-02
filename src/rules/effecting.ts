import type { Effect } from 'kyr-lang';
import type { EffectContext } from '../effect-context';
import type { Fighter } from '../model';
import type { Condition } from './catalog-schema';
import type { Combatant } from './fighting';
import type { Modifiers } from './modifiers';

// What the rules ask of the effect resolver above them (OR-7212: the rules a pure leaf). A rule that takes part in an
// effect's resolution (an image taking a blow, a chain's leap, a perk's reward, a law of a place) calls back into the
// resolver that called it; it is given that resolver, never imports it. src/effects.ts gives itself as it loads, and
// every rule that asks is reached only through it: asked of before, it says so by name.
export interface EffectEngine {
  // Deem values for an actor's expressions (ActorValues with its gathered bonuses).
  context(actor: Fighter, castingLevel?: number): Record<string, number>;
  // Orsino's gatherEffects: a fighter's modifiers from everything it holds.
  modifiers(fighter: Fighter): Modifiers;
  immune(fighter: Fighter, kind: string): boolean;
  combatant(fighter: Fighter): Combatant;
  save(target: Fighter, kind: string, difficulty: number, context: EffectContext): boolean;
  apply(effect: Effect, target: Fighter, rolled: number, context: EffectContext): void;
  expire(target: Fighter, ticking: (s: Fighter['statuses'][number]) => boolean, context: EffectContext): void;
  periodic(target: Fighter, id: string, source: string | undefined, context: EffectContext): void;
  // A condition by its id (unknown, it throws).
  status(id: string): Condition;
}
export class Effecting {
  private static given?: EffectEngine;
  static provide(engine: EffectEngine): void { this.given = engine; }
  static get engine(): EffectEngine {
    if (!this.given) {
      throw new Error('The rules were asked to resolve an effect before the resolver gave itself: import src/effects');
    }
    return this.given;
  }
}
