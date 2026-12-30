import { Callings } from '../ports/callings';
import { SaveProgression } from './save-progression';
import { Conditions } from '../ports/conditions';
import type { ArenaAbility, Effect, Save } from 'kyr-lang';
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
  static delayed(a: { spell?: ArenaAbility['spell']; effects?: Effect[] }) {
    const summon = a.effects?.some(e => e.kind === 'summon');
    if (summon && a.spell?.bargain) { return 'negates'; }
    if ((summon && a.spell?.shadow) || (a.spell?.disbelief && a.effects?.some(e =>
      e.kind === 'apply' && Conditions.of(e.status)?.modifiers.images))) {
      return 'disbelief';
    }
    return undefined;
  }
  // Delayed saves use the level of the spell and the caster's score at the original casting.
  static difficulty(level: number, values: Record<string, number>): number {
    return 10 + level + Fighting.statMod(values.castingScore!) + (values.bonusSpellDC ?? 0);
  }
  // Named saves use the effective level. A printed monster save cancels its level in FixedStatBlock.
  // A Kyr hazard using an attribute alone has no base save.
  static base(target: Fighter, quality: string): number {
    return SaveProgression.base(target.classId ? Callings.of(target.classId)?.goodSaves : undefined,
      target.level, quality);
  }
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
    if (save.kind) { return this.direct(target, save.kind, difficulty, { ...context, expressions }); }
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
  // Direct spell saves can name a harm for bonuses and immunity. A later save against death
  // or a wound still follows its local limit even when the damage came from a spell.
  static independent(kind: string, spell = false): boolean {
    return spell || ModifierSet.broadSaves.includes(kind);
  }
  static limited(target: Fighter, kind: string, spell = false): boolean {
    return !this.independent(kind, spell) && (target.saved?.[kind] ?? 0) >= RuleConstants.saveLimit;
  }
  static direct(target: Fighter, kind: string, difficulty: number, context: EffectContext): boolean {
    return this.roll(target, { kind, difficulty, spell: !!context.spell }, context);
  }
  static save(target: Fighter, kind: string, difficulty: number, context: EffectContext): boolean {
    return this.roll(target, { kind, difficulty, spell: false }, context);
  }
  private static roll(target: Fighter, check: { kind: string; difficulty: number; spell: boolean },
    context: EffectContext): boolean {
    const { kind, difficulty, spell } = check;
    const actor = context.actor?.id ?? context.source?.id, turn = context.turn;
    if (!actor) { throw new Error('Effects require a source identity'); }
    if (Effecting.given.immune(target, kind)) {
      context.events.push({ type: 'save', turn, actor, target: target.id, rolled: 0, difficulty, success: true,
        kind, immune: true });
      return true;
    }
    const attribute = RuleConstants.saveKinds[kind] as Attribute;
    const broad = this.independent(kind, spell), modifiers = Effecting.given.modifiers(target);
    const face = this.face(target, context);
    const die = broad ? face : Math.max(1, face + (modifiers.allRolls ?? 0));
    const modifier = Fighting.statMod(Effecting.given.scores(target)[attribute]);
    const bonus = this.saveModifier(target, kind) + StrikeMagic.saveBonus(target, context)
      + (broad ? modifiers.allRolls ?? 0 : 0);
    const base = this.base(target, attribute), total = die + modifier + base + bonus;
    const limit = this.limited(target, kind, spell);
    const success = broad ? Fighting.passes(face, total, difficulty) : !limit && total >= difficulty;
    if (!broad && success) { (target.saved ??= {})[kind] = (target.saved[kind] ?? 0) + 1; }
    context.events.push({ type: 'save', turn, actor, target: target.id, rolled: total, die, modifier, stat: attribute,
      ...target.classId ? { base } : { level: target.level }, bonus, difficulty, success, kind,
      ...limit ? { limit: true } : {} });
    return success;
  }
}
