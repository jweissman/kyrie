import { Nonlethal } from './rules/nonlethal';
import { AbilityUse } from './ability-use';
import { Effects, type EffectContext } from './effects';
import { Positions } from './rules/positions';
import { Targeting } from './rules/targeting';
import type { ArenaAbility, Effect } from 'kyr-lang';
import type { Fighter } from './model';

// Orsino's reactions (AbilityHandler.performReactions): a creature's statuses may answer what a creature on the other
// side does: its use of a named ability (onEnemyMelee, onEnemyCharge), an effect of a kind (onEnemyAttack), or the
// casting of a spell (onEnemyCasting, onEnemyOffensiveCasting). The answer comes before the deed lands; an attacker it
// fells does nothing more. A reaction does not set off further reactions.
export class Reactions {
  // The keys a deed provokes, as Orsino names them: onEnemy + the ability's name, and onEnemy + the effect's type.
  static keys(ability: string | undefined, effect: Effect): string[] {
    const named = ability ? [`onEnemy${ability.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('')}`] : [];
    const type = { attack: 'Attack', damage: 'Damage', heal: 'Heal', drain: 'Drain', summon: 'Summon', kill: 'Kill',
      cast: 'Cast', revive: 'Resurrect', remove: 'RemoveStatus', apply: effect.save ? 'Debuff' : 'Buff' }[effect.kind as string];
    return [...named, ...type ? [`onEnemy${type}`] : []];
  }
  // asked: the keys, made only where someone here holds a condition that answers anything (most fights have none).
  static provoke(actor: Fighter, asked: () => string[], context: EffectContext) {
    if (context.hooking || !context.fighters.some(f => f.statuses.some(s => Effects.status(s.id).hooks?.reactions))) {
      return;
    }
    const keys = asked();
    for (const reactor of Targeting.candidates('enemies', actor, context.fighters)) {
      for (const key of keys) {
        const effects = Reactions.of(reactor, key);
        if (!effects.length || reactor.hp === 0 || Nonlethal.out(reactor) || actor.hp === 0) { continue; }
        context.events.push({ type: 'react', turn: context.turn, actor: reactor.id, target: actor.id, detail: key });
        const inner: EffectContext = { ...context, actor: reactor, hooking: true, drawn: undefined };
        let missed = false;
        for (const effect of effects) {
          // "And it ends": a reaction that lifts the very stance it comes from lifts it from whoever holds it, whether
          // or not what came before it told (the holder's Overwatch and Blade Barrier never ended, the attacker being
          // searched for them, and a missed blow stopped the rest: the review's A5).
          const own = effect.kind === 'remove'
            && reactor.statuses.some(s => Reactions.answers(s.id, key) && Effects.removes(effect, s.id));
          if (missed && !own) { continue; }
          const target = effect.target === 'self' || own ? reactor : actor;
          if (target.hp === 0 || reactor.hp === 0) { break; }
          const told = AbilityUse.effectOn(effect, target, { expressions: context.expressions!, context: inner });
          if (!told) { missed = true; }
        }
      }
    }
  }
  // After a spell: the caster's own onOffensiveCasting, then what the other side answers to casting.
  static cast(ability: ArenaAbility, actor: Fighter | undefined, context: EffectContext, completed?: string) {
    if (!actor || !ability.spell) { return; }
    const offensive = ability.effects.some(e => ['enemy', 'enemies', 'random enemy', 'random enemies'].includes(e.target)
      || e.target === 'all' && !!Positions.area(ability));
    if (offensive) {
      // A spell cannot break the invisibility it just bestowed.
      AbilityUse.hooks(actor, 'onOffensiveCasting', actor, { ...context, exceptGroup: completed });
      Reactions.provoke(actor, () => ['onEnemyOffensiveCasting'], context);
    }
    Reactions.provoke(actor, () => ['onEnemyCasting'], context);
  }
  // Whether a condition is one that answers this.
  static answers(status: string, key: string): boolean { return !!Effects.status(status).hooks?.reactions?.[key]; }
  static of(fighter: Fighter, key: string): Effect[] {
    return [...new Set(fighter.statuses.map(s => s.id))]
      .flatMap(id => Effects.status(id).hooks?.reactions?.[key] ?? []);
  }
}
