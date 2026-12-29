import { Nonlethal } from './nonlethal';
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
  // Force reaches from the Material Plane into the Ethereal, never the reverse.
  static ethereal(f: Fighter): boolean { return f.statuses.some(s => s.id === 'ethereal'); }
  static reaches(actor: Fighter, f: Fighter, effect?: Effect): boolean {
    if (effect && this.confined(f) && effect.kind !== 'remove') { return false; }
    if (actor === f || (!actor.statuses.length && !f.statuses.length)) { return true; }
    const here = this.ethereal(actor), there = this.ethereal(f);
    return here === there || (there && effect?.kind === 'damage' && effect.damageType === 'force'
      && !!Effecting.given.modifiers(actor).seeInvisible);
  }
  static bound(f: Fighter) { return f.statuses.some(s => Conditions.of(s.id)?.bindsSoul); }
  // A sealed prisoner cannot keep the battle going alone. An ally can still lift the seal.
  static standing(f: Fighter) { return f.hp > 0 && !Nonlethal.out(f) && !this.confined(f); }
  static confined(f: Fighter) { return f.statuses.some(s => Conditions.of(s.id)?.confined); }
  static reachable(effect: Effect, f: Fighter, actor?: Fighter) {
    if (this.confined(f) && effect.kind !== 'remove') { return false; }
    return (f.hp > 0 || effect.kind === 'revive' || effect.target === 'dead enemy') && (!actor || this.reaches(actor, f, effect));
  }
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
    if (target === 'dead enemy') { return f.hp === 0 && !friend && !this.bound(f); }
    if (target === 'dead ally') { return f.hp === 0 && friend && !this.bound(f); }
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
    if (friend && this.confined(f)) { return true; }
    if (its.untargetable) { return false; }
    if (!its.invisible || !(target === 'enemy' || target === 'creature' && !friend)) { return true; }
    if (f.statuses.some(s => s.id === 'superior_invisible')) {
      return actor.statuses.some(s => s.id === 'truesight');
    }
    return !!own.seeInvisible || !!own.blindsight && this.ethereal(actor) === this.ethereal(f);
  }
  private static readonly hostile: ReadonlySet<Target> = new Set(['enemy', 'enemies', 'random enemy', 'random enemies']);
  // Positive energy mends living allies and harms undead foes. Heal also cleanses its living recipients.
  static positive(effects: readonly Effect[]): boolean {
    const heal = effects[0], harm = effects.at(-1);
    if (heal?.kind !== 'heal' || heal.targetTrait !== 'living' || harm?.kind !== 'damage'
      || harm.damageType !== 'radiant' || harm.targetTrait !== 'undead') { return false; }
    const clean = effects[1];
    return (effects.length === 2 || (effects.length === 3 && clean?.kind === 'remove'
      && clean.target === heal.target && clean.targetTrait === 'living'))
      && ((heal.target === 'ally' && harm.target === 'enemy')
        || (heal.target === 'allies' && harm.target === 'enemies'));
  }
  static wounds(effects: readonly Effect[]): boolean {
    if (this.positive(effects)) { return true; }
    const [harm, cure] = effects;
    if (effects.length !== 2 || harm?.targetTrait !== 'living' || cure?.targetTrait !== 'undead') { return false; }
    if (harm.kind === 'damage' && harm.damageType === 'necrotic' && cure.kind === 'apply') {
      return harm.target === 'enemy' && cure.target === 'enemy' && harm.touch === 'melee' && cure.touch === 'melee';
    }
    if (harm.kind === 'enervate' && cure.kind === 'apply') {
      return harm.target === 'enemy' && cure.target === 'ally';
    }
    return harm.kind === 'damage' && harm.damageType === 'necrotic' && cure.kind === 'heal'
      && ((harm.target === 'enemy' && cure.target === 'ally')
        || (harm.target === 'enemies' && cure.target === 'allies'));
  }
  // Whether every one of an ability's effects needs a kind of whom it falls on (charm on people, turn undead on the
  // dead, a weapon spell on one with a weapon in hand).
  private static kinds(effects: Effects): boolean {
    return effects.every(e => e.kind === 'dismiss' || e.targetTrait || e.targetWithoutTrait
      || e.targetWithoutRace || e.targetArmor || WeaponMagic.binds(e));
  }
  // Whom an ability can be aimed at: each its aimed effects could all fall on, of the kind they need when the whole
  // ability needs one; none if any of its effects reaches no one, when the ability is not offered at all. undefined
  // where it is aimed at nobody (Positions.aims).
  // Reckoned once an ability: it had been reckoned again for every fighter weighed as a target, most of the time a
  // forecast's trials spent (OR-114).
  static aimed(effects: Effects, reach: Reach): readonly Fighter[] | undefined {
    const kind = Targeting.kinds(effects), whom = effects.map(effect => {
      const all = reach.of(effect.target);
      if (!reach.divided) { return kind ? all.filter(f => Targeting.matches(effect, f)) : all; }
      return all.filter(f => Targeting.reaches(reach.actor, f, effect) && (!kind || Targeting.matches(effect, f)));
    });
    // Of two audiences either will do: only the matching effect lands.
    if (Targeting.wounds(effects)) {
      const either = reach.fighters.filter(f => whom.some(w => w.includes(f)));
      return !either.length || Targeting.selected(effects[0]!.target) ? either : undefined;
    }
    let aimed: readonly Fighter[] | undefined;
    for (const [i, all] of whom.entries()) {
      if (!all.length) { return []; }
      if (Targeting.selected(effects[i]!.target)) { aimed = aimed?.filter(f => all.includes(f)) ?? all; }
    }
    return aimed;
  }
  // Whether one in particular is among them, read of that one alone: a fight asks it of every blow meant after every
  // act, and had worked out whom each could be aimed at to answer it. undefined where it is aimed at nobody.
  static aimable(effects: Effects, actor: Fighter, target: Fighter, fighters: Fighter[]): boolean | undefined {
    const by = { actor, own: Effecting.given.modifiers(actor), kind: Targeting.kinds(effects) };
    if (Targeting.wounds(effects)) {
      const either = fighters.filter(f => effects.some(e => Targeting.falls(e, f, by)));
      return Targeting.selected(effects[0]!.target) ? either.includes(target) : either.length ? undefined : false;
    }
    let aimed: true | undefined;
    for (const effect of effects) {
      if (Targeting.selected(effect.target)) {
        if (!Targeting.falls(effect, target, by)) { return false; }
        aimed = true;
      } else if (!fighters.some(f => Targeting.falls(effect, f, by))) { return false; }
    }
    return aimed;
  }
  private static falls(effect: Effect, f: Fighter, by: { actor: Fighter; own: Modifiers; kind: boolean }): boolean {
    return Targeting.comes(effect.target, by.actor, f, by.own) && Targeting.reaches(by.actor, f, effect)
      && (!by.kind || Targeting.matches(effect, f));
  }
  // Whether a creature is of the kind an effect wants (the SRD's "one animal", "one humanoid", "undead"): a trait it
  // bears, or its body's kind or type (a wolf is an animal and a beast, though no trait says so: Orsino's Hold Animal
  // had fallen on none, srd-proving-cases.md case 48).
  static living(traits?: readonly string[], type?: string) {
    return !traits?.includes('undead') && !traits?.includes('construct') && !['undead', 'construct'].includes(type ?? '');
  }
  static bears(f: Fighter, trait: string): boolean {
    if (trait.includes('|')) { return trait.split('|').some(t => Targeting.bears(f, t)); }
    const alignment = FighterBody.alignment(f);
    if (alignment === trait || alignment?.split(' ').includes(trait)) { return true; }
    const body = FighterBody.of(f);
    if (trait === 'living') {
      return this.living(f.traits, body?.type);
    }
    // A skeleton keeps its shape, but Hold Animal and Hold Person need a living subject.
    if (['animal', 'beast', 'humanoid'].includes(trait) && !this.living(f.traits, body?.type)) { return false; }
    if (f.traits?.includes(trait)) { return true; }
    return !!body && (body.kind === trait || body.type === trait);
  }
  static withinHitDice(effect: Effect, fighter: Fighter, actor?: Fighter, level?: number): boolean {
    const range = effect.targetHitDice;
    if (!range) { return true; }
    // A borrowed body must fit both the caster's level and the recipient's Hit Dice.
    if (range.min && actor && effect.kind === 'apply' && Conditions.of(effect.status)?.form?.breed
      && range.min > Math.min(15, level ?? CastingLevel.of(actor, ActorValues.hitDice(actor)))) { return false; }
    const dice = ActorValues.hitDice(fighter);
    if (range.casterMinus !== undefined) {
      return !!actor && dice <= (level ?? CastingLevel.of(actor, ActorValues.hitDice(actor))) - range.casterMinus;
    }
    return dice >= (range.min ?? 0) && dice <= (range.max ?? Infinity);
  }
  private static matches(effect: Effect, fighter: Fighter): boolean {
    if (effect.targetArmor && fighter.equipment?.armor?.type !== effect.targetArmor) { return false; }
    if (this.confined(fighter) && effect.kind !== 'remove') { return false; }
    if (effect.kind === 'dismiss' && (!fighter.summoner || fighter.summonedRounds === undefined)) { return false; }
    if (effect.kind === 'apply' && WeaponMagic.binds(effect)
      && !WeaponMagic.eligible(fighter.equipment?.weapon, effect.status, fighter.statuses)) { return false; }
    // Reserve limited places in mass cures and inflictions for creatures they can help or hurt.
    if (effect.kind === 'heal' && !fighter.nonlethal && fighter.hp >= fighter.maxHp && (effect.targetTrait === 'construct'
      || effect.targetTrait === 'undead'
      || (effect.targetTrait === 'living' && effect.target === 'allies'))) { return false; }
    if (effect.targetWithoutRace && effect.targetWithoutRace === fighter.raceId) { return false; }
    return (!effect.targetTrait || this.bears(fighter, effect.targetTrait))
      && (!effect.targetWithoutTrait || !this.bears(fighter, effect.targetWithoutTrait));
  }
  static eligible(effect: Effect, fighter: Fighter, actor?: Fighter, level?: number): boolean {
    if (actor && !this.reaches(actor, fighter, effect)) { return false; }
    const hp = effect.targetHp;
    if (hp && (fighter.hp < (hp.min ?? 1) || fighter.hp > (hp.max ?? Infinity))) { return false; }
    return this.matches(effect, fighter) && this.withinHitDice(effect, fighter, actor, level)
      && (!effect.targetWithoutStatus || !fighter.statuses.some(status =>
        Conditions.resolve(status.id) === Conditions.resolve(effect.targetWithoutStatus!)
        || (effect.targetWithoutStatus === 'flight' && ['levitating', 'mist_body'].includes(status.id))
        || Conditions.of(status.id)?.supersedes === effect.targetWithoutStatus));
  }
  static validate(effect: Effect) {
    if (effect.kind === 'apply' && effect.contest && (!['trip', 'grapple'].includes(effect.contest.skill)
      || !Number.isSafeInteger(effect.contest.modifier))) { throw new Error('Invalid opposed check'); }
    if (effect.targetWithoutStatus !== undefined && (typeof effect.targetWithoutStatus !== 'string'
      || !Conditions.of(effect.targetWithoutStatus))) { throw new Error('Unknown excluded target status'); }
  }
  private static readonly chosen: ReadonlySet<Target> = new Set(['enemy', 'ally', 'dead ally', 'dead enemy', 'creature']);
  static selected(target: Target): boolean { return this.chosen.has(target); }
}
