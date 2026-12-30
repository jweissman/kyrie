import { ActorValues } from './actor-values';
import { CastingLevel } from './casting-level';
import type { Condition } from './catalog-schema';
import { Conditions } from '../ports/conditions';
import type { Fighter } from '../model';
import { Effecting } from './effecting';
import type { ConditionInstance } from '../creature';
import type { EffectContext } from '../effect-context';

export class Dispel {
  static breakOnDamage(target: Fighter, context: EffectContext) {
    for (const s of target.statuses) {
      if (Conditions.of(s.id)?.breakOnDamage) { this.counter(s.id, target, context); }
    }
  }
  // Replace the current form only after the new one lands. A failed attempt leaves the body intact.
  static supersede(id: string, status: Condition, target: Fighter, context: EffectContext) {
    this.counter(status.supersedes, target, context);
    if (!status.form) { return; }
    for (const s of target.statuses) {
      if (s.id !== id && Conditions.of(s.id)?.form) { this.counter(s.id, target, context); }
    }
  }
  // Slow and Haste each spend the cast lifting the other.
  static counter(id: string | undefined, target: Fighter, context: EffectContext): boolean {
    if (!id || !target.statuses.some(s => s.id === id)) { return false; }
    for (const s of target.statuses) { if (s.id === id) { s.remaining = 0; } }
    Effecting.given.expire(target, s => s.id === id, context);
    return true;
  }
  private static level({ actor, castingLevel }: EffectContext) {
    return castingLevel ?? (actor ? CastingLevel.of(actor, ActorValues.hitDice(actor)) : 1);
  }
  static metadata(effect: { dispellable?: boolean }, context: EffectContext): Partial<ConditionInstance> {
    // A lasting injury can outlive the magic that inflicted it.
    if (!(effect.dispellable ?? (context.spell && !context.spellProfile?.instantaneous))) { return {}; }
    const casterLevel = this.level(context);
    return { dispellable: true, casterLevel,
      ...context.spellCastId ? { dispelGroup: context.spellCastId } : {} };
  }
  static conditions(statuses: ConditionInstance[], context: EffectContext, cap: 10 | 20 | 'all' = 10):
    ConditionInstance[] {
    if (cap === 'all') { return statuses.filter(s => s.dispellable); }
    const groups = new Map<string, ConditionInstance[]>();
    for (const status of statuses.filter(s => s.dispellable)) {
      const key = status.dispelGroup ? `cast:${status.dispelGroup}`
        : `condition:${status.id}:${status.by ?? ''}:${status.source ?? ''}`;
      groups.set(key, [...groups.get(key) ?? [], status]);
    }
    const casts = [...groups.values()];
    if (context.aim?.area === 'burst') {
      casts.sort((a, b) => (b[0]!.casterLevel ?? 1) - (a[0]!.casterLevel ?? 1));
      return casts.find(group => this.condition(group[0]!, context, cap)) ?? [];
    }
    return casts.flatMap(group => this.condition(group[0]!, context, cap) ? group : []);
  }
  static condition(status: ConditionInstance, context: EffectContext, cap: 10 | 20 = 10): boolean {
    if (!status.dispellable) { return false; }
    const identity = status.dispelGroup ?? `condition:${status.id}:${status.by ?? ''}:${status.source ?? ''}`;
    return this.check({ identity, caster: status.by, level: status.casterLevel ?? 1 }, context, cap);
  }
  static check(spell: { identity: string; caster?: string; level: number }, context: EffectContext, cap: 10 | 20) {
    if (spell.caster && spell.caster === context.actor?.id) { return true; }
    if (!context.expressions) { throw new Error('Dispel requires seeded expressions'); }
    const level = Math.min(cap, this.level(context));
    return context.expressions.numberAt(`dispel:${spell.identity}`, '1d20') + level >= 11 + spell.level;
  }
}