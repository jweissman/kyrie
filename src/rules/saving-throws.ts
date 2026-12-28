import type { Save } from 'kyr-lang';
import type { Expressions } from './expressions';
import { RuleConstants } from '../ports/rule-constants';
import type { Attribute } from './catalog-schema';
import type { Fighter } from '../model';
import type { EffectContext } from '../effect-context';
import { Effecting } from './effecting';
import { Fighting } from './fighting';
import { FixedStatBlock } from './fixed-stat-block';
import { ModifierSet } from './modifiers';
import { StrikeMagic } from './strike-magic';

export class SavingThrows {
  // Category saves follow Orsino's handleSave: d20 (with allRolls) + the category's attribute modifier + level +
  // saveVersus<Category> + saveVersusAll ≥ DC; immunity succeeds; only local categories exhaust their saves. Attribute
  // saves (a Kyr hazard's "dexterity save") add the attribute modifier and saveVersusAll.
  private static face(target: Fighter, context: EffectContext) {
    const modifiers = Effecting.given.modifiers(target);
    const first = Fighting.natural(() => context.expressions!.number('1d20'), modifiers);
    if (!context.advantage) { return first; }
    const second = Fighting.natural(() => context.expressions!.number('1d20'), modifiers);
    context.advantage.face = Math.max(first, second);
    return context.advantage.face;
  }
  static resolve(roll: { save: Save; target: Fighter; difficulty: number }, expressions: Expressions,
    context: EffectContext) {
    const { save, target, difficulty } = roll;
    if (save.kind) { return Effecting.given.save(target, save.kind, difficulty, { ...context, expressions }); }
    const actor = context.actor?.id ?? context.source?.id, turn = context.turn;
    if (!actor) { throw new Error('Effects require a source identity'); }
    const stat = Effecting.given.scores(target)[save.stat as Attribute];
    if (stat === undefined) { throw new Error(`Unknown saving stat ${save.stat}`); }
    const face = this.face(target, { ...context, expressions });
    const die = Math.max(1, face + (Effecting.given.modifiers(target).allRolls ?? 0));
    const modifier = Fighting.statMod(stat) + this.saveModifier(target) + StrikeMagic.saveBonus(target, context);
    const total = die + modifier, success = total >= difficulty;
    context.events.push({ type: 'save', turn, actor, target: target.id, rolled: total, die, modifier, stat: save.stat,
      difficulty, success });
    return success;
  }
  static saveModifier(fighter: Fighter, kind?: string): number {
    const m = Effecting.given.modifiers(fighter);
    const block = kind ? FixedStatBlock.save(fighter, kind) : 0;
    const quality = kind ? RuleConstants.saveKinds[kind] : undefined;
    const base = quality && ModifierSet.broadSaves.find(name => RuleConstants.saveKinds[name] === quality);
    const broad = base && base !== kind ? (m.saves?.[base] ?? 0) - (m.savesTwice?.[`${base}:${kind}`] ?? 0) : 0;
    return (m.saveVersusAll ?? 0) + (kind ? m.saves?.[kind] ?? 0 : 0) + broad + block;
  }
  // Fortitude, Reflex and Will are independent saves. Orsino's other categories retain their encounter limit.
  static limited(target: Fighter, kind: string): boolean {
    return !ModifierSet.broadSaves.includes(kind) && (target.saved?.[kind] ?? 0) >= RuleConstants.saveLimit;
  }
  static save(target: Fighter, kind: string, difficulty: number, context: EffectContext): boolean {
    const actor = context.actor?.id ?? context.source?.id, turn = context.turn;
    if (!actor) { throw new Error('Effects require a source identity'); }
    if (Effecting.given.immune(target, kind)) {
      context.events.push({ type: 'save', turn, actor, target: target.id, rolled: 0, difficulty, success: true,
        kind, immune: true });
      return true;
    }
    const attribute = RuleConstants.saveKinds[kind] as Attribute;
    const broad = ModifierSet.broadSaves.includes(kind), modifiers = Effecting.given.modifiers(target);
    const face = this.face(target, context);
    const die = broad ? face : Math.max(1, face + (modifiers.allRolls ?? 0));
    const modifier = Fighting.statMod(Effecting.given.scores(target)[attribute]);
    const bonus = this.saveModifier(target, kind) + StrikeMagic.saveBonus(target, context)
      + (broad ? modifiers.allRolls ?? 0 : 0);
    const total = die + modifier + target.level + bonus;
    const limit = this.limited(target, kind);
    const success = broad ? Fighting.passes(face, total, difficulty) : !limit && total >= difficulty;
    if (!broad && success) { (target.saved ??= {})[kind] = (target.saved[kind] ?? 0) + 1; }
    context.events.push({ type: 'save', turn, actor, target: target.id, rolled: total, die, modifier, stat: attribute,
      level: target.level, bonus, difficulty, success, kind, ...limit ? { limit: true } : {} });
    return success;
  }
}
