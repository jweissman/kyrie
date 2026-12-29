import type { Effect, Save } from 'kyr-lang';
import type { Fighter } from './model';
import type { Expressions } from './rules/expressions';
import { Effects, type EffectContext } from './effects';
import { SavingThrows } from './rules/saving-throws';
import { SaveOutcome } from './rules/save-outcome';

export class SpellSaves {
  static succeeds(save: Save, target: Fighter, { expressions, context }: { expressions: Expressions;
    context: EffectContext }, values: Record<string, number>) {
    const passed = context.spellSaves?.get(save) ?? SavingThrows.resolve({
      save, target, difficulty: expressions.amount(save.difficulty, values)
    }, expressions, context);
    if (passed && !(save.kind && Effects.immune(target, save.kind))) { this.saved(target, context); }
    return passed;
  }
  // Only the spell's own saves count. Damage may also provoke a death or condition save.
  static saved(target: Fighter, context: EffectContext) {
    const caster = context.actor;
    if (!context.spell || !caster || caster.team === target.team || !caster.hp) { return; }
    const dice = Effects.modifiers(target).spellSaveDamage;
    if (!dice) { return; }
    const amount = context.expressions!.numberAt(`spell-save:${target.id}:${caster.id}`, String(dice));
    Effects.damage(caster, { amount, type: 'true', triggers: false }, { ...context, actor: target,
      source: undefined, spell: false, storedSpell: true, reflected: true });
  }

  static partial(effect: Effect, target: Fighter, { context, expressions }: {
    context: EffectContext; expressions: Expressions }, values: Record<string, number>) {
    if (effect.kind === 'apply' && effect.save?.harm) {
      const { amount, damageType } = effect.save.harm;
      Effects.damage(target, { amount: expressions.harm(amount, values), type: damageType, triggers: false }, context);
      return true;
    }
    if (effect.kind === 'apply' && (effect.save?.lesser || effect.save?.lesserStatus)) {
      Effects.apply(SaveOutcome.reduced(effect, target), target, 0, context);
      return true;
    }
    if (effect.kind === 'damage' && effect.survive) {
      Effects.apply(effect, target, expressions.harm(effect.survive, values), context);
      return true;
    }
    if (effect.kind !== 'kill' || !effect.survive) { return false; }
    Effects.damage(target, { amount: expressions.harm(effect.survive, values), type: 'untyped' }, context);
    if (effect.stun) {
      Effects.condition({ kind: 'apply', target: 'enemy', status: effect.stun, duration: 1 }, target, context);
    }
    return true;
  }
}
