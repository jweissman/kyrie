import type { Fighter } from './model';
import { Spellcasting } from './rules/spellcasting';
import { SpellResistance } from './rules/spell-resistance';
import { DailyUses } from './rules/daily-uses';
import { SavingThrows } from './rules/saving-throws';
import { Touch } from './rules/touch';
import type { ArenaAbility, Effect, Save } from 'kyr-lang';
import { Conditions } from './ports/conditions';
import { Effects, type EffectContext } from './effects';
import { SpellModes } from './rules/spell-modes';
import { Metamagic } from './rules/metamagic';
import { Targeting } from './rules/targeting';
import { Positions } from './rules/positions';

// Spend the ward once for the entire spell. Turning changes the recipient, never the source or slot.
// An effect redirected onto the caster still gets its saving throw, and cannot turn again.
export class SpellTurning {
  // A ward excludes only its bearer, even from an area. A targeted dispel can bring it down.
  static ward(a: ArenaAbility, actor: Fighter | undefined, target: Fighter): string | undefined {
    if (!a.spell) { return; }
    const tags = a.spell.descriptors;
    if (tags?.includes('death') && Targeting.bears(target, 'undead|construct')) { return 'Death immunity'; }
    if (tags?.includes('mind-affecting') && Targeting.bears(target, 'undead|construct|ooze|plant|vermin')) {
      // A single condition with its own immunity already reports an immune save (e.g. Sleep).
      const e = a.effects.length === 1 ? a.effects[0] : undefined;
      if (!(e?.kind === 'apply' && e.save?.kind && e.save.success !== 'half' && Effects.immune(target, e.save.kind))) {
        return 'Mind-affecting immunity';
      }
    }
    if (actor === target) { return; }
    for (const s of target.statuses) {
      const c = Conditions.of(s.id), stop = c?.stopsSpell;
      if (c?.blocksDescriptor && tags?.includes(c.blocksDescriptor)) { return c.name; }
      if (stop === undefined) { continue; }
      if (typeof stop === 'number') {
        if (a.spell.level <= stop && !a.effects.some(e => e.kind === 'remove' && e.dispel && e.target === 'creature')) {
          return c!.name;
        }
      } else {
        const id = SpellModes.copied(a.id) ?? Metamagic.original(a.id);
        if (c?.namedLimit && !a.spell.resistance) { continue; }
        const names = Array.isArray(stop) && c?.namedLimit ? stop.slice(0, s.amount ?? 0) : stop;
        if (typeof names === 'string' ? names === id : names.includes(id)) { return c!.name; }
      }
    }
    if (tags?.includes('fear') && Effects.immune(target, 'fear')) { return 'Fear immunity'; }
    return;
  }
  // An emanation needs its chosen bearer. A failed cast leaves no ward on bystanders.
  static bearer(a: ArenaAbility, id: string, context: EffectContext, resisted: Set<string>) {
    const bearer = context.fighters.find(f => f.id === id);
    if (bearer && (resisted.has(id) || context.resisting?.get(id) === false || this.ward(a, context.actor, bearer))) {
      for (const f of context.fighters) { resisted.add(f.id); }
    }
  }
  static admitted(cast: ArenaAbility, target: Fighter, context: EffectContext, blocked: Set<string>) {
    if (blocked.has(target.id)) { return false; }
    const ward = this.ward(cast, context.actor, target);
    if (!ward) { return true; }
    blocked.add(target.id);
    context.events.push({ type: 'intercept', ward, turn: context.turn, actor: target.id,
      target: context.actor?.id ?? Effects.sourceId(context) });
    return false;
  }

  static level(a: ArenaAbility, context: EffectContext) {
    if (!a.spell) { return 0; }
    const actor = context.actor, level = Metamagic.slot(a);
    if (!actor || !level || context.free || DailyUses.innate(actor, a)) { return level; }
    return (Spellcasting.slotFor(actor, a) ?? level - 1) + 1;
  }

  // A spell may deal damage before it calls for a save. Settle its saves first, keeping each
  // result for normal resolution unless a natural twenty redirects the entire casting.
  private static saves(a: ArenaAbility, foe: Fighter, context: EffectContext,
    { level, effects }: { level: number; effects: Effect[] }) {
    const actor = context.actor!, expressions = context.expressions!;
    const saves = [...a.resist ? [a.resist] : [], ...effects.flatMap(e => e.save ? [e.save] : [])];
    if (!saves.length || !Effects.modifiers(foe).turnOnSave) { return a; }
    if (!effects.every(e => Touch.lands(e, actor, foe, context))) { return { ...a, effects: [] }; }
    if (!SpellResistance.overcomes(foe, context)) { return { ...a, effects: [] }; }
    const results = new Map<Save, boolean>();
    for (const save of saves) {
      const advantage: { face?: number } = {};
      const difficulty = expressions.amount(save.difficulty, Effects.context(actor, context.castingLevel));
      const success = SavingThrows.resolve({ save, target: foe, difficulty }, expressions, { ...context, advantage });
      if (advantage.face === 20 && level <= 7) { return this.turn(a, foe, context, effects); }
      results.set(save, success);
    }
    context.spellSaves = results;
    return effects.some(e => e.touch) ? { ...a, effects: effects.map(e => ({ ...e, touch: undefined })) } : a;
  }

  static resolve(a: ArenaAbility, id: string, context: EffectContext,
    cast: { level: number; effects: Effect[] }): ArenaAbility {
    const { effects } = cast;
    const actor = context.actor, level = a.spell?.level;
    if (!actor || level === undefined || context.reflected || Positions.area(a) || !effects.length
      || effects.some(e => !['enemy', 'creature'].includes(e.target) || e.chain || e.group || e.kind === 'cast')) {
      return a;
    }
    const foe = context.fighters.find(f => f.id === id);
    if (!foe || actor.team === foe.team || this.ward(a, actor, foe)) { return a; }
    if (!level || effects.some(e => e.touch || e.target !== 'enemy') || !this.passive(foe, a, context, level)) {
      return this.saves(a, foe, context, cast);
    }
    return this.turn(a, foe, context, effects);
  }

  private static passive(foe: Fighter, a: ArenaAbility, context: EffectContext, level: number) {
    // The worn defence gets first refusal. Only a spell that passes it spends the finite ward.
    const chance = Effects.modifiers(foe).reflectSpellChance;
    if (!chance || context.expressions!.numberAt(`turn:${foe.id}:${a.id}`, '1d100') > 100 * chance) {
      const ward = foe.statuses.find(s => s.amount && Conditions.of(s.id)?.turnSpells);
      if (!ward?.amount) { return false; }
      const enough = ward.amount >= level;
      ward.amount = Math.max(0, ward.amount - level);
      if (!ward.amount) {
        ward.remaining = 0;
        Effects.expire(foe, s => s === ward, context);
      }
      if (!enough) { return false; }
    }
    return true;
  }
  private static turn(a: ArenaAbility, foe: Fighter, context: EffectContext, effects: Effect[]) {
    const actor = context.actor!;
    context.events.push({ type: 'intercept', turned: true, turn: context.turn, actor: foe.id, target: actor.id });
    return { ...a, effects: effects.map(e => ({ ...e, target: 'self' as const })) };
  }
}
