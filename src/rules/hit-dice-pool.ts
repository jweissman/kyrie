import { SpellTargets } from './spell-targets';
import { Effecting } from './effecting';
import { ActorValues } from './actor-values';
import { Positions } from './positions';
import { Targeting } from './targeting';
import type { ArenaAbility, Effect } from 'kyr-lang';
import type { Fighter } from '../model';

// A pool of Hit Dice (the SRD's Sleep: "affects 4 Hit Dice of creatures"): of those an effect would fall on, the ones
// of fewest Hit Dice first, in the fight's order among equals, as many as the pool holds. It stops at the first it
// cannot hold (the Hit Dice left over are wasted), so none of more than the pool is ever touched. Whoever is proof
// against the effect's save (the undead against sleep) takes nothing from the pool and still saves, immune, as before.
// Fixed bodies use their stat block's Hit Dice; other creatures use their level.
export class HitDicePool {
  static validateRange(effect: Effect) {
    SpellTargets.validate(effect);
    const range = effect.targetHitDice;
    if (range?.casterMinus === undefined) { this.bounds(range, 'Hit Dice'); }
    else if (!Number.isSafeInteger(range.casterMinus) || range.casterMinus < 0 || effect.target !== 'enemies'
      || range.min !== undefined || range.max !== undefined) { throw new Error('Invalid caster level threshold'); }
    this.bounds(effect.targetHp, 'hit point');
  }
  private static bounds(range: Effect['targetHp'], unit: string) {
    if (range && ((range.min === undefined && range.max === undefined)
      || (range.min !== undefined && (!Number.isSafeInteger(range.min) || range.min < 1))
      || (range.max !== undefined && (!Number.isSafeInteger(range.max) || range.max < 1))
      || (range.min !== undefined && range.max !== undefined && range.min > range.max))) {
      throw new Error(`Invalid target ${unit} range`);
    }
  }
  static held(effect: Pick<Effect, 'hitDice' | 'save'>, fighters: readonly Fighter[]): Fighter[] {
    if (effect.hitDice === undefined) { return [...fighters]; }
    const proof = new Set(fighters.filter(f => HitDicePool.proof(effect, f)).map(f => f.id)), held = new Set(proof);
    let left = effect.hitDice;
    const candidates = fighters.filter(f => !proof.has(f.id)).map(f => ({ f, dice: ActorValues.hitDice(f) }))
      .sort((a, b) => a.dice - b.dice);
    for (const { f, dice } of candidates) {
      if (dice > left) { break; }
      left -= dice;
      held.add(f.id);
    }
    return fighters.filter(f => held.has(f.id));
  }
  // Where an ability with a pool may be aimed: only where it would hold someone, never at those all of more.
  static aims(ability: ArenaAbility, actor: Fighter, targets: Fighter[], fighters: readonly Fighter[]): Fighter[] {
    const pool = ability.effects.find(e => e.hitDice !== undefined), area = Positions.area(ability);
    const grouped = ability.effects.find(e => e.group);
    if (grouped) {
      return targets.filter(t => SpellTargets.pick(grouped, actor, t.id, { fighters: [...fighters], area }).length > 0);
    }
    const ranged = ability.effects.length > 0
      && ability.effects.every(effect => effect.targetHitDice || effect.targetHp || effect.targetWithoutStatus
        || (area && (effect.targetTrait || effect.targetWithoutTrait || effect.targetWithoutRace)));
    if (!pool && !ranged) { return targets; }
    const area = Positions.area(ability);
    return targets.filter(target => {
      const caught = area ? Positions.caught(actor, target.id, area, fighters) : [target];
      if (pool && !HitDicePool.held(pool, caught).length) { return false; }
      return !ranged || ability.effects.some(effect => caught.some(f => Targeting.eligible(effect, f, actor)));
    });
  }
  private static proof(effect: Pick<Effect, 'save'>, f: Fighter): boolean {
    return !!effect.save?.kind && Effecting.given.immune(f, effect.save.kind);
  }
}
