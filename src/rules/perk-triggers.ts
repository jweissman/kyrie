import { Effecting } from './effecting';
import type { EffectContext } from '../effect-context';
import type { ArenaAbility } from 'kyr-lang';
import type { Fighter } from '../model';
import { Perks } from './perks';
import { Coinage } from './coinage';

// What a holder's perks do when its ability has been resolved: an offensive spell's extra damage (Orsino's
// onOffensiveCasting), and on each enemy the ability killed, the holder's rewards (onKill: gold, experience, a status
// such as a war horde's blood frenzy).
export class PerkTriggers {
  static after(ability: ArenaAbility, actor: Fighter | undefined, alive: readonly Fighter[], context: EffectContext) {
    if (!actor) { return; }
    const at = { ...actor.environment ? { environment: actor.environment } : {} };
    if (ability.resist && !ability.spell?.willingAllies) {
      const enemies = context.fighters.filter(f => f.team !== actor.team);
      for (const extra of Perks.triggers(actor.traits, 'onOffensiveCasting', at)) {
        for (const target of enemies.filter(f => alive.includes(f) && f.hp > 0)) {
          const values = Effecting.given.context(actor, context.castingLevel);
          const amount = context.expressions!.number(extra.amount, values);
          Effecting.given.apply({ kind: 'damage', amount: { kind: 'literal', value: amount }, damageType: extra.damageType,
            target: 'enemy' }, target, amount, context);
        }
      }
    }
    const killed = context.fighters.filter(f => f.hp === 0 && f.team !== actor.team && alive.includes(f));
    for (const reward of killed.flatMap(() => Perks.triggers(actor.traits, 'onKill', at))) {
      if (reward.status) {
        Effecting.given.apply({ kind: 'apply', status: reward.status, duration: 1, target: 'self' }, actor, 0, context);
      }
      for (const resource of ['gold', 'experience'] as const) {
        const roll = reward[resource] && context.expressions!.number(reward[resource],
          Effecting.given.context(actor, context.castingLevel));
        if (!roll) { continue; }
        // Orsino's gold is in gold pieces; Kyr pays a coin for every ten.
        const amount = resource === 'gold'
          ? Math.round(roll * Perks.bonus(actor.traits, 'goldMultiplier', at) / Coinage.given.scale()) : roll;
        if (!amount) { continue; }
        Effecting.given.apply({ kind: 'gain', amount: { kind: 'literal', value: amount }, resource, target: 'self' },
          actor, amount, context);
      }
    }
  }
}
