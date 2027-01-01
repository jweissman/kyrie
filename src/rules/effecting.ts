import type { Effect } from 'kyr-lang';
import { Port } from '../ports/port';
import type { EffectContext } from '../effect-context';
import type { Fighter } from '../model';
import type { Attribute, Condition } from './catalog-schema';
import type { Combatant } from './fighting';
import type { Dice, Modifiers } from './modifiers';

// What the rules ask of the effect resolver above them (OR-7212: the rules a pure leaf). A rule that takes part in an
// effect's resolution (an image taking a blow, a chain's leap, a perk's reward, a law of a place) calls back into the
// resolver that called it; it is given that resolver, never imports it. src/effects.ts gives itself as it loads, and
// every rule that asks is reached only through it: asked of before, it says so by name.
export interface EffectEngine {
  // Deem values for an actor's expressions (ActorValues with its gathered bonuses).
  context(actor: Fighter, castingLevel?: number): Record<string, number>;
  // A modifier that may be dice, thrown by whoever has it.
  dice(value: Dice | undefined, context: EffectContext, actor?: Fighter): number;
  // Orsino's gatherEffects: a fighter's modifiers from everything it holds.
  scores(fighter: Fighter): Record<Attribute, number>;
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
export const Effecting = new Port<EffectEngine>('the effect resolver', 'import src/effects, which gives itself as it '
  + 'loads');
