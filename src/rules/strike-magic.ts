import type { Effect } from 'kyr-lang';
import { ActorValues } from './actor-values';
import { Touch } from './touch';
import { Targeting } from './targeting';
import type { Condition } from './catalog-schema';
import type { Fighter } from '../model';
import type { EffectContext } from '../effect-context';
import { Conditions } from '../ports/conditions';
import { RuleConstants } from '../ports/rule-constants';
import { Fighting, type Combatant, type WeaponProfile } from './fighting';
import { Effecting } from './effecting';
import { WeaponMagic } from './weapon-magic';
import { FighterBody } from './fighter-body';
import { FixedStatBlock } from './fixed-stat-block';
import { SpellResistance } from './spell-resistance';

type Pursuit = NonNullable<Condition['pursuit']>;
type Attempt = { caster: Fighter; foe: Fighter; bonus: number; context: EffectContext };
// Wards that depend on the two people in a blow. A hand follows the chosen enemy. Only its caster has cover.
export class StrikeMagic {
  static source(effect: Effect, target: Fighter, context: EffectContext, ability?: string): EffectContext {
    if (effect.kind !== 'apply' || Conditions.of(effect.status)?.stacking !== 'source-refresh') { return context; }
    if (WeaponMagic.binds(effect)) { return WeaponMagic.bound(context, target, effect.status); }
    if (!context.actor || context.source) { return context; }
    return { ...context, source: { id: `${context.actor.id}:${ability ?? 'hook'}`, kind: 'ability' } };
  }
  static saveBonus(target: Fighter, context: Pick<EffectContext, 'spell'>): number {
    if (!context.spell) { return 0; }
    return target.statuses.reduce((best, s) => Math.max(best, Conditions.of(s.id)?.spellSave ?? 0), 0);
  }

  static combatant(fighter: Fighter): Combatant {
    const engine = Effecting.given, scores = engine.scores(fighter), fixedToHit = FixedStatBlock.toHit(fighter, scores);
    const weapon = WeaponMagic.profile(fighter, fighter.equipment?.weapon ?? RuleConstants.combat.fist);
    const modifiers = engine.modifiers(fighter);
    const strength = weapon.secondary ? Fighting.statMod(scores.strength) : 0;
    let shieldedFromMe: string[] | undefined;
    for (const s of fighter.statuses) {
      if (s.by && Conditions.of(s.id)?.interposes) { (shieldedFromMe ??= []).push(s.by); }
    }
    return { id: fighter.id, shieldedFromMe, level: fighter.level,
      strength: scores.strength, dexterity: scores.dexterity,
      armorAc: fighter.equipment?.armorAc ?? 0, hide: fighter.equipment?.hide ?? 0,
      weapon: weapon.secondary ? { ...weapon, damageBonus: Math.min(strength, Math.floor(strength / 2)) } : weapon,
      modifiers: weapon.keen ? { ...modifiers,
        criticalRangeIncrease: Math.max(1, modifiers.criticalRangeIncrease ?? 0) } : modifiers,
      ...fixedToHit !== undefined ? { fixedToHit } : {} };
  }
  // Only a landed melee blow answers the shield. Heat is damage, so two shields cannot set each other off.
  static answer(holder: Fighter, attacker: Fighter, context: EffectContext, power?: WeaponProfile['disruption']) {
    if (power && holder.hp && Targeting.bears(holder, 'undead') && ActorValues.hitDice(holder) <= power.level) {
      const cast = { ...context, actor: attacker, spell: true, castingLevel: power.level };
      if (!Effecting.given.save(holder, 'will', power.difficulty, cast)) {
        Effecting.given.apply({ kind: 'kill', target: 'enemy' }, holder, 0, cast);
      }
    }
    if (!context.expressions || holder === attacker || !attacker.hp) { return; }
    for (const s of holder.statuses) {
      const ward = Conditions.of(s.id), strike = ward?.strike, aura = ward?.aura;
      if (aura && s.amount && FighterBody.alignment(attacker)?.split(' ').includes(aura.against)) {
        const actor = context.fighters.find(f => f.id === s.by) ?? holder;
        const back = { ...context, actor, castingLevel: s.casterLevel, spell: true,
          source: { kind: 'ability' as const, id: s.id } };
        if (!Effecting.given.save(attacker, aura.save, s.amount, back)) {
          Effecting.given.apply(aura.effect, attacker, 0, back);
        }
      }
      if (strike?.when !== 'melee-hit') { continue; }
      const level = s.casterLevel ?? holder.level;
      const back = { ...context, actor: holder, castingLevel: level, resisting: new Map<string, boolean>() };
      if (SpellResistance.overcomes(attacker, back)) {
        this.harm(attacker, strike, s.id, back);
      }
    }
  }
  // One attempt on the marked foe's turn. A miss or a lost contest leaves the hand until its clock expires.
  static pursue(foe: Fighter, context: EffectContext) {
    if (!context.expressions || !foe.hp) { return; }
    for (const s of foe.statuses) {
      const rule = Conditions.of(s.id), force = rule?.pursuit;
      if (!s.by || !force) { continue; }
      const caster = context.fighters.find(f => f.id === s.by);
      if (!caster || !foe.hp || Effecting.given.modifiers(foe).untargetable) { continue; }
      const bonus = (s.casterLevel ?? caster.level) + Fighting.statMod(s.amount ?? 10);
      const cast = { ...context, actor: caster, castingLevel: s.casterLevel, spell: true,
        source: { kind: 'ability' as const, id: s.id } };
      const attempt = { caster, foe, bonus, context: cast };
      if (force.disintegrate && force.damage) {
        this.sphere(attempt, force.damage);
        continue;
      }
      const hit = this.contact(attempt, force, rule.name);
      if (hit) { this.lands(attempt, force, hit === 'critical'); }
    }
  }
  private static sphere({ caster, foe, bonus, context }: Attempt, amount: NonNullable<Pursuit['damage']>) {
    const engine = Effecting.given, dice = context.expressions!;
    const effect: Effect = { kind: 'damage', target: 'enemy', damageType: 'untyped', amount,
      touch: 'ranged', triggers: false };
    if (!Touch.lands(effect, caster, foe, context)) { return; }
    const dc = 19 + bonus - (context.castingLevel ?? caster.level) + (engine.modifiers(caster).bonusSpellDC ?? 0);
    const harm = engine.save(foe, 'fortitude', dc, context) ? dice.number('5d6')
      : dice.harm(amount, engine.context(caster, context.castingLevel));
    engine.apply(effect, foe, harm, context);
  }
  private static contact(at: Attempt, force: Pursuit, name: string) {
    const { caster, foe, bonus, context } = at, dice = context.expressions!;
    if (force.push) { return this.contest(at, force.push, 'push') && 'hit'; }
    const hand = { level: 1, strength: 10, dexterity: 10, armorAc: 0, fixedToHit: bonus + force.attack,
      modifiers: { criticalRangeIncrease: force.threat ? 20 - force.threat : 0 },
      weapon: { id: context.source!.id, name, type: 'force', damage: '0' } };
    const defender = this.combatant(foe);
    const hit = force.grapple ? Fighting.touch(hand, defender, n => dice.number(`1d${n}`), false)
      : Fighting.attack(hand, defender, () => dice.number('1d20'), () => dice.number('1d100'));
    const critical = !!force.threat && hit.critical;
    context.events.push({ ...hit, critical, type: 'attack', turn: context.turn, actor: caster.id, target: foe.id,
      ...force.grapple ? { touch: 'melee' as const } : {}, weapon: hand.weapon.id, weaponName: name });
    if (!hit.success || (force.grapple && !this.contest(at, bonus + force.grapple, 'grapple'))) { return false; }
    return critical ? 'critical' : 'hit';
  }
  static canApply(effect: Extract<Effect, { kind: 'apply' }>, foe: Fighter,
    context: EffectContext, resisted?: boolean) {
    if (effect.save && resisted) { return false; }
    const { contest } = effect, caster = context.actor;
    if (!contest) { return true; }
    if (!caster?.hp || !Targeting.eligible(effect, foe, caster)) { return false; }
    let bonus = contest.modifier;
    if (context.spellProfile?.contestLevel) {
      const values = Effecting.given.context(caster, context.castingLevel);
      bonus += values.castingLevel ?? caster.level;
      if (contest.skill === 'trip') { bonus += Fighting.statMod(values.castingScore ?? 10); }
    }
    return StrikeMagic.contest({ caster, foe, context }, bonus, contest.skill, 'strength');
  }
  // Natural weapons and spell hands can both start a hold. Trip resists with the better physical score.
  static contest({ caster, foe, context }: Omit<Attempt, 'bonus'>, modifier: number,
    skill: 'grapple' | 'push' | 'trip', stat = 'hand') {
    const dice = context.expressions!, die = dice.number('1d20'), rolled = die + modifier;
    const { strength, dexterity } = Effecting.given.scores(foe);
    const score = skill === 'trip' ? Math.max(strength, dexterity) : strength;
    const opposing = (skill === 'grapple' ? ActorValues.hitDice(foe) : 0) + Fighting.statMod(score);
    const difficulty = dice.number('1d20') + opposing;
    const success = rolled > difficulty || (rolled === difficulty && modifier > opposing);
    context.events.push({ type: 'check', turn: context.turn, actor: caster.id, skill, stat,
      die, modifier, rolled, difficulty, success });
    return success;
  }
  private static lands({ caster, foe, bonus, context }: Attempt, force: Pursuit, critical: boolean) {
    const engine = Effecting.given;
    if (force.damage) {
      const values = engine.context(caster, context.castingLevel), dice = context.expressions!;
      const amount = dice.harm(force.damage, values) + (critical ? dice.harm(force.damage, values) : 0);
      engine.apply({ kind: 'damage', damageType: 'force', amount: force.damage, target: 'enemy', triggers: false },
        foe, amount, context);
    }
    if (!foe.hp) { return; }
    const dc = 10 + (force.stun?.level ?? 0) + bonus - (context.castingLevel ?? caster.level)
      + (engine.modifiers(caster).bonusSpellDC ?? 0);
    const status = force.stun && !engine.save(foe, 'fortitude', dc, context) ? force.stun.status : force.hold;
    if (status) { engine.apply({ kind: 'apply', status, duration: 1, target: 'enemy' }, foe, 0, context); }
  }
  private static harm(target: Fighter, strike: NonNullable<Condition['strike']>, id: string, context: EffectContext) {
    const { damageType, amount } = strike, engine = Effecting.given;
    const rolled = context.expressions!.harm(amount, engine.context(context.actor!, context.castingLevel));
    engine.apply({ kind: 'damage', damageType, amount, target: 'enemy', triggers: false }, target, rolled,
      { ...context, spell: true, source: { kind: 'ability', id } });
  }
}
