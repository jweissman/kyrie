import { AbilityUse } from './ability-use';
import { Content } from './content';
import { Targeting } from './rules/targeting';
import { Positions } from './rules/positions';
import type { Amount, ArenaAbility, Effect } from 'kyr-lang';
import type { EffectContext } from './effects';
import type { Expressions } from './rules/expressions';
import type { Fighter } from './model';

interface Options { expressions: Expressions; context: EffectContext; resisted?: boolean; ability?: string }
type Took = 'full' | 'partial' | false;

// Effects made of other effects (Ability.handleSingleEffect): one drawn at random (randomEffect), the next in turn
// (cycleEffects, kept per caster and ability across castings), or another ability performed at no cost (cast).
export class CompoundEffects {
  static one(effect: Extract<Effect, { kind: 'random' | 'cycle' }>, target: Fighter, options: Options): Took {
    const actor = options.context.actor, n = effect.effects.length;
    let chosen: Effect;
    if (effect.kind === 'random') { chosen = effect.effects[options.expressions.number(`1d${n}`) - 1]!; }
    else {
      const cycles = actor ? actor.cycles ??= {} : {}, key = options.ability ?? 'cycle', i = cycles[key] ?? 0;
      chosen = effect.effects[i % n]!;
      cycles[key] = (i + 1) % n;
    }
    // A nested effect aimed at the user lands on the user (Orsino's randomEffect target correction).
    return AbilityUse.effectOn(chosen, chosen.target === 'self' && actor ? actor : target, options);
  }
  // A fixed-level consumable uses the minimum casting score for its spell level (SRD Magic Item Basics).
  // Bind the saves on a copy so a later exposure or recovery keeps the same DC as the first roll.
  private static stored(spell: ArenaAbility): ArenaAbility {
    if (!spell.spell) { return spell; }
    const level = spell.spell.level;
    const difficulty = { kind: 'literal' as const, value: 10 + level + Math.floor(level / 2) };
    return { ...spell, effects: spell.effects.map(e => this.bindSave(e, difficulty)),
      ...spell.resist && { resist: { ...spell.resist, difficulty } } };
  }
  private static bindSave(effect: Effect, difficulty: Amount): Effect {
    if (effect.kind === 'random' || effect.kind === 'cycle') {
      effect = { ...effect, effects: effect.effects.map(e => this.bindSave(e, difficulty)) };
    }
    return effect.save ? { ...effect, save: { ...effect.save, difficulty } } : effect;
  }
  // The named ability, by the same creature, on the same target when it may be, else on the first it may.
  static cast(effect: Extract<Effect, { kind: 'cast' }>, target: Fighter, options: Options): Took {
    const actor = options.context.actor;
    const inner = Content.abilities.find(a => a.id === effect.ability);
    if (!actor || !inner) { return false; }
    const aimed = inner.effects.find(e => Targeting.selected(e.target));
    const candidates = aimed ? Targeting.candidates(aimed.target, actor, options.context.fighters) : [];
    // An area it casts is let loose where this one is aimed (a scroll of fireball read at the foe's rear).
    const loose = Positions.area(inner) ? target.id : actor.id;
    const recipient = candidates.find(c => c.id === target.id) ?? candidates[0];
    const chosen = !aimed ? loose : recipient?.id;
    if (!chosen) { return false; }
    // An incidental spell such as a randomly drawn Flare can find its victim already immune to another dose.
    const castingLevel = effect.castingLevel ?? options.context.castingLevel;
    if (aimed && recipient && inner.effects.length === 1
      && !Targeting.eligible(aimed, recipient, actor, castingLevel)) { return false; }
    const stored = effect.castingLevel !== undefined && options.context.source?.kind === 'item';
    const result = AbilityUse.perform(stored ? this.stored(inner) : inner, chosen, options.expressions, {
      ...options.context, ...stored && { storedSpell: true },
      ...castingLevel === undefined ? {} : { castingLevel }, free: true
    });
    return result.outcome === 'failure' ? false : result.outcome === 'partial' ? 'partial' : 'full';
  }
}
