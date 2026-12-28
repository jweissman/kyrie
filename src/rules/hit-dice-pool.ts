import type { EffectContext } from '../effect-context';
import { Amounts } from './amounts';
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
    if (effect.rolledHitDice && (effect.hitDice !== undefined || effect.group || effect.target !== 'enemies'
      || !Amounts.valid(Amounts.text(effect.rolledHitDice)))) { throw new Error('Invalid rolled Hit Dice pool'); }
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
  // A burst with several Hit Dice bands spends the first effect's pool once across all bands.
  // Reserve recipients before resistance or any change in their conditions.
  static bands(effects: readonly Effect[]): boolean {
    return effects.length > 1 && !!effects[0]?.rolledHitDice
      && effects.every(e => e.target === 'enemies' && e.targetHitDice);
  }
  static eligible(effects: readonly Effect[], caught: Fighter[], actor: Fighter, level?: number) {
    return caught.filter(f => !Effecting.given.modifiers(f).untargetable
      && effects.some(e => Targeting.eligible(e, f, actor, level)));
  }
  static preview(effects: readonly Effect[], caught: Fighter[], actor: Fighter) {
    const pool = effects[0]!.rolledHitDice!, eligible = this.eligible(effects, caught, actor);
    const values = Effecting.given.context(actor), hitDice = Amounts.mean(pool, values);
    if (Amounts.dice(pool).length || Amounts.mean(Amounts.maximum(pool), values) !== hitDice) { return eligible; }
    return this.held({ hitDice }, eligible);
  }
  static reserve(effects: readonly Effect[], context: EffectContext) {
    const { actor, aim } = context;
    if (!actor || !aim || !this.bands(effects)) { return; }
    const caught = Positions.caught(actor, aim.at, aim.area, context.fighters);
    aim.caught = this.roll(effects[0]!, this.eligible(effects, caught, actor, context.castingLevel), context);
  }
  // Once per burst, after payment. A preview has no right to draw from the caster's stream.
  static roll(effect: Effect, fighters: Fighter[], context: EffectContext): Fighter[] {
    if (!effect.rolledHitDice) { return fighters; }
    const values = context.actor ? Effecting.given.context(context.actor, context.castingLevel) : context.values ?? {};
    const hitDice = context.expressions!.amount(effect.rolledHitDice, values);
    return this.held({ hitDice, save: effect.save }, fighters);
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
  static candidates(effect: Effect, caught: Fighter[], actor: Fighter) {
    return this.held(effect, caught.filter(f => Targeting.eligible(effect, f, actor)));
  }
  // Where an ability with a pool may be aimed: only where it would hold someone, never at those all of more.
  static aims(ability: ArenaAbility, actor: Fighter, targets: readonly Fighter[], fighters: readonly Fighter[]):
    readonly Fighter[] {
    let pool: Effect | undefined, grouped: Effect | undefined, ranged = ability.effects.length > 0, kinds = ranged;
    for (const effect of ability.effects) {
      if (effect.hitDice !== undefined) { pool ??= effect; }
      if (effect.group) { grouped ??= effect; }
      const within = !!(effect.targetHitDice ?? effect.targetHp ?? effect.targetWithoutStatus);
      ranged &&= within;
      kinds &&= within || !!(effect.targetTrait ?? effect.targetWithoutTrait ?? effect.targetWithoutRace);
    }
    if (grouped) {
      const area = Positions.area(ability), effect = grouped;
      return targets.filter(t => SpellTargets.pick(effect, actor, t.id, {
        fighters: [...fighters], area, level: actor.innateSpells?.[ability.id]?.castingLevel }).length > 0);
    }
    // An area whose every effect wants a kind is let loose only where one of that kind stands.
    ranged ||= kinds && !!Positions.area(ability);
    if (!pool && !ranged) { return targets; }
    const area = Positions.area(ability);
    return targets.filter(target => {
      const caught = area ? Positions.caught(actor, target.id, area, fighters) : [target];
      if (this.bands(ability.effects)) { return this.preview(ability.effects, caught, actor).length > 0; }
      if (pool && !this.candidates(pool, caught, actor).length) { return false; }
      return !ranged || ability.effects.some(effect => caught.some(f => Targeting.eligible(effect, f, actor)));
    });
  }
  private static proof(effect: Pick<Effect, 'save'>, f: Fighter): boolean {
    return !!effect.save?.kind && Effecting.given.immune(f, effect.save.kind);
  }
}
