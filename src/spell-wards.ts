import type { Fighter } from './model';
import type { ArenaAbility } from 'kyr-lang';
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
  static admitted(cast: ArenaAbility, target: Fighter, context: EffectContext, blocked: Set<string>) {
    if (blocked.has(target.id)) { return false; }
    const ward = this.ward(cast, context.actor, target);
    if (!ward) { return true; }
    blocked.add(target.id);
    context.events.push({ type: 'intercept', ward, turn: context.turn, actor: target.id,
      target: context.actor?.id ?? Effects.sourceId(context) });
    return false;
  }

  static resolve(a: ArenaAbility, id: string, context: EffectContext): ArenaAbility {
    const actor = context.actor, level = a.spell?.level;
    if (!actor || !level || context.reflected || Positions.area(a) || !a.effects.length
      || a.effects.some(e => e.target !== 'enemy' || e.touch || e.chain || e.group || e.kind === 'cast')) { return a; }
    const foe = context.fighters.find(f => f.id === id);
    const ward = foe?.statuses.find(s => s.amount && Conditions.of(s.id)?.turnSpells);
    if (!foe || !ward?.amount || actor.team === foe.team || this.ward(a, actor, foe)) { return a; }
    const enough = ward.amount >= level;
    ward.amount = Math.max(0, ward.amount - level);
    if (!ward.amount) {
      ward.remaining = 0;
      Effects.expire(foe, s => s === ward, context);
    }
    if (!enough) { return a; }
    context.events.push({ type: 'intercept', turned: true, turn: context.turn, actor: foe.id, target: actor.id });
    return { ...a, effects: a.effects.map(e => ({ ...e, target: 'self' as const })) };
  }
}
