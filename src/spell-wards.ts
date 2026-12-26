import type { ArenaAbility } from 'kyr-lang';
import { Conditions } from './ports/conditions';
import { Effects, type EffectContext } from './effects';
import { Positions } from './rules/positions';

// Spend the ward once for the entire spell. Turning changes the recipient, never the source or slot.
// An effect redirected onto the caster still gets its saving throw, and cannot turn again.
export class SpellTurning {
  static resolve(a: ArenaAbility, id: string, context: EffectContext): ArenaAbility {
    const actor = context.actor, level = a.spell?.level;
    if (!actor || !level || context.reflected || Positions.area(a) || !a.effects.length
      || a.effects.some(e => e.target !== 'enemy' || e.touch || e.chain || e.group || e.kind === 'cast')) { return a; }
    const foe = context.fighters.find(f => f.id === id);
    const ward = foe?.statuses.find(s => s.amount && Conditions.of(s.id)?.turnSpells);
    if (!foe || !ward?.amount || actor.team === foe.team) { return a; }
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
