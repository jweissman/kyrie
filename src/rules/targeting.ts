import { WeaponMagic } from './weapon-magic';
import type { Fighter } from '../model';
import type { ArenaAbility, Effect, Target } from 'kyr-lang';
import { Effecting } from './effecting';
import type { Modifiers } from './modifiers';
import type { Reach } from './reach';
import { FighterBody } from './fighter-body';
import { CastingLevel } from './casting-level';
import { ActorValues } from './actor-values';
import { Conditions } from '../ports/conditions';

type Effects = ArenaAbility['effects'];
export class Targeting {
  static candidates(target: Target, actor: Fighter, fighters: Fighter[]): Fighter[] {
    const own = Effecting.given.modifiers(actor);
    return fighters.filter(f => Targeting.comes(target, actor, f, own));
  }
  // Whether one is among those a kind of target comes to for an actor (own: the actor's modifiers).
  // A creature whose allegiance has changed (Orsino's charm) sees its own side as the enemy and the other as friends;
  // to everyone else it is still on the side it began on.
  private static comes(target: Target, actor: Fighter, f: Fighter, own: Modifiers): boolean {
    // What the act names and the place (it, here) are no one in a fight: an ability aimed only so is not offered there.
    if (target === 'it' || target === 'here') { return false; }
    // Itself is itself, whatever it is under: looked for first, and no one else's conditions read.
    if (target === 'self') { return f.id === actor.id && f.hp !== 0; }
    const friend = (f.team === actor.team) !== !!own.changeAllegiance;
    if (target === 'dead ally') { return f.hp === 0 && friend; }
    if (f.hp === 0) { return false; }
    // Whose side it is on is asked before what it is under, which takes the longer to read.
    const itself = f.id === actor.id;
    if (target !== 'creature' && target !== 'all' && (friend || itself) === Targeting.hostile.has(target)) { return false; }
    // One out of reach (Orsino's untargetable: invulnerable, mazed, time-walking) is aimed at by no one but itself.
    // Orsino lets whoever aims at it save to reach it after all; Kyr's is beyond reach while it lasts.
    // The one foe gone for is never one unseen (Orsino's invisible), unless the invisible are seen; what falls on
    // every foe falls on them too.
    if (itself) { return true; }
    const its = Effecting.given.modifiers(f);
    return !its.untargetable && !(target === 'enemy' && !own.seeInvisible && its.invisible);
  }
  // Negative energy can hurt a living foe or mend an undead ally. Either audience suffices.
  static wounds(effects: readonly Effect[]): boolean {
    const [harm, cure] = effects;
    return effects.length === 2 && harm?.kind === 'damage' && harm.damageType === 'necrotic'
      && cure?.kind === 'heal'
      && harm.targetTrait === 'living' && cure.targetTrait === 'undead'
      && ((harm.target === 'enemy' && cure.target === 'ally')
        || (harm.target === 'enemies' && cure.target === 'allies'));
  }
  // Whom each of an ability's effects can be aimed at, of the kind it needs when the whole ability needs one (charm on
  // people, turn undead on the dead), by id; none if any reaches no one, when the ability is not offered at all.
  // Reckoned once an ability: it had been reckoned again for every fighter weighed as a target, most of the time a
  // forecast's trials spent (OR-114). known: whom each kind of target comes to for this actor as the fight stands,
  // for one who asks of ability after ability (FightOptions), so that each is worked out once for them all.
  static reach(effects: ArenaAbility['effects'], actor: Fighter, fighters: Fighter[],
    known: Reached = new Map()): Map<ArenaAbility['effects'][number], ReadonlySet<string>> | undefined {
    const kind = effects.every(e => e.targetTrait || e.targetWithoutTrait || e.targetWithoutRace
      || WeaponMagic.binds(e));
    const either = Targeting.wounds(effects);
    const reach = new Map<ArenaAbility['effects'][number], ReadonlySet<string>>();
    for (const effect of effects) {
      let whom = known.get(effect.target);
      if (!whom) {
        const all = Targeting.candidates(effect.target, actor, fighters);
        known.set(effect.target, whom = { all, ids: new Set(all.map(f => f.id)) });
      }
      const ids = !kind ? whom.ids
        : new Set(whom.all.filter(f => Targeting.matches(effect, f)).map(f => f.id));
      if (!ids.size && !either) { return undefined; }
      reach.set(effect, ids);
    }
    if (either) {
      const ids = new Set([...reach.values()].flatMap(set => [...set]));
      if (!ids.size) { return undefined; }
      // Aimed spells ask for one id shared by all their effects. Only the matching effect lands.
      for (const effect of effects) { reach.set(effect, ids); }
    }
    return reach;
  }
  // Whether a creature is of the kind an effect wants (the SRD's "one animal", "one humanoid", "undead"): a trait it
  // bears, or its body's kind or type (a wolf is an animal and a beast, though no trait says so: Orsino's Hold Animal
  // had fallen on none, srd-proving-cases.md case 48).
  static bears(f: Fighter, trait: string): boolean {
    if (trait.includes('|')) { return trait.split('|').some(t => Targeting.bears(f, t)); }
    const alignment = FighterBody.alignment(f);
    if (alignment === trait || alignment?.split(' ').includes(trait)) { return true; }
    const body = FighterBody.of(f);
    if (trait === 'living') {
      return !f.traits?.includes('undead') && !['undead', 'construct'].includes(body?.type ?? '');
    }
    if (f.traits?.includes(trait)) { return true; }
    return !!body && (body.kind === trait || body.type === trait);
  }
  static withinHitDice(effect: Effect, fighter: Fighter, actor?: Fighter, level?: number): boolean {
    const range = effect.targetHitDice;
    if (!range) { return true; }
    const dice = ActorValues.hitDice(fighter);
    if (range.casterMinus !== undefined) {
      return !!actor && dice <= (level ?? CastingLevel.of(actor, ActorValues.hitDice(actor))) - range.casterMinus;
    }
    return dice >= (range.min ?? 0) && dice <= (range.max ?? Infinity);
  }
  private static matches(effect: Effect, fighter: Fighter): boolean {
    if (WeaponMagic.binds(effect) && !WeaponMagic.eligible(fighter.equipment?.weapon)) { return false; }
    // A mass infliction reserves its limited places for creatures it can help or hurt.
    if (effect.kind === 'heal' && effect.targetTrait === 'undead' && fighter.hp >= fighter.maxHp) { return false; }
    if (effect.targetWithoutRace && effect.targetWithoutRace === fighter.raceId) { return false; }
    return (!effect.targetTrait || this.bears(fighter, effect.targetTrait))
      && (!effect.targetWithoutTrait || !this.bears(fighter, effect.targetWithoutTrait));
  }
  static eligible(effect: Effect, fighter: Fighter, actor?: Fighter, level?: number): boolean {
    const hp = effect.targetHp;
    if (hp && (fighter.hp < (hp.min ?? 1) || fighter.hp > (hp.max ?? Infinity))) { return false; }
    return this.matches(effect, fighter) && this.withinHitDice(effect, fighter, actor, level)
      && (!effect.targetWithoutStatus || !fighter.statuses.some(status =>
        Conditions.resolve(status.id) === Conditions.resolve(effect.targetWithoutStatus!)
        || Conditions.of(status.id)?.supersedes === effect.targetWithoutStatus));
  }
  static validate(effect: Effect) {
    if (effect.targetWithoutStatus !== undefined && (typeof effect.targetWithoutStatus !== 'string'
      || !Conditions.of(effect.targetWithoutStatus))) { throw new Error('Unknown excluded target status'); }
  }
  private static readonly chosen: ReadonlySet<Target> = new Set(['enemy', 'ally', 'dead ally', 'creature']);
  static selected(target: Target): boolean { return this.chosen.has(target); }
}
