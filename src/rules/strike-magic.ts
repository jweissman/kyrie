import type { Condition } from './catalog-schema';
import type { Fighter } from '../model';
import type { EffectContext } from '../effect-context';
import { Conditions } from '../ports/conditions';
import { RuleConstants } from '../ports/rule-constants';
import { Fighting, type Combatant } from './fighting';
import { Effecting } from './effecting';
import { WeaponMagic } from './weapon-magic';
import { FixedStatBlock } from './fixed-stat-block';
import { SpellResistance } from './spell-resistance';

// Wards that depend on the two people in a blow. A hand follows the chosen enemy. Only its caster has cover.
export class StrikeMagic {
  static combatant(fighter: Fighter): Combatant {
    const engine = Effecting.given, scores = engine.scores(fighter), fixedToHit = FixedStatBlock.toHit(fighter, scores);
    let shieldedFromMe: string[] | undefined;
    for (const s of fighter.statuses) {
      if (s.by && Conditions.of(s.id)?.interposes) { (shieldedFromMe ??= []).push(s.by); }
    }
    return { id: fighter.id, shieldedFromMe, level: fighter.level,
      strength: scores.strength, dexterity: scores.dexterity,
      armorAc: fighter.equipment?.armorAc ?? 0, hide: fighter.equipment?.hide ?? 0,
      weapon: WeaponMagic.profile(fighter, fighter.equipment?.weapon ?? RuleConstants.combat.fist),
      modifiers: engine.modifiers(fighter), ...fixedToHit !== undefined ? { fixedToHit } : {} };
  }
  // Only a landed melee blow answers the shield. Heat is damage, so two shields cannot set each other off.
  static answer(holder: Fighter, attacker: Fighter, context: EffectContext) {
    if (!context.expressions || holder === attacker || !attacker.hp) { return; }
    for (const s of holder.statuses) {
      const strike = Conditions.of(s.id)?.strike;
      if (strike?.when !== 'melee-hit') { continue; }
      const level = s.casterLevel ?? holder.level;
      const back = { ...context, actor: holder, castingLevel: level, resisting: new Map<string, boolean>() };
      if (SpellResistance.overcomes(attacker, back)) {
        this.harm(attacker, strike, s.id, back);
      }
    }
  }
  // One attempt on the marked foe's turn. A miss or a lost contest leaves the hand until its clock expires.
  static crush(foe: Fighter, context: EffectContext) {
    if (!context.expressions || !foe.hp) { return; }
    for (const s of foe.statuses) {
      const strike = Conditions.of(s.id)?.strike;
      if (!s.by || strike?.when !== 'grapple') { continue; }
      const caster = context.fighters.find(f => f.id === s.by);
      if (!caster || !foe.hp || Effecting.given.modifiers(foe).untargetable) { continue; }
      const bonus = (s.casterLevel ?? caster.level) + Fighting.statMod(s.amount ?? 10);
      if (this.grapple(caster, foe, bonus, context)) {
        this.harm(foe, strike, s.id, { ...context, actor: caster, castingLevel: s.casterLevel });
      }
    }
  }
  private static grapple(caster: Fighter, foe: Fighter, bonus: number, context: EffectContext) {
    const dice = context.expressions!;
    const hand = { level: 1, strength: 35, dexterity: 10, armorAc: 0, modifiers: {}, fixedToHit: bonus + 11,
      weapon: { id: 'hand', name: 'Crushing Hand', type: 'force', damage: '2d6+12' } };
    const defender = this.combatant(foe);
    const hit = Fighting.touch(hand, defender, n => dice.number(`1d${n}`), false);
    context.events.push({ ...hit, type: 'attack', turn: context.turn, actor: caster.id, target: foe.id,
      touch: 'melee', weapon: hand.weapon.id, weaponName: hand.weapon.name });
    if (!hit.success) { return false; }
    const die = dice.number('1d20'), modifier = bonus + 16, rolled = die + modifier;
    const opposing = foe.level + Fighting.statMod(defender.strength);
    const difficulty = dice.number('1d20') + opposing;
    const success = rolled > difficulty || (rolled === difficulty && modifier > opposing);
    context.events.push({ type: 'check', turn: context.turn, actor: caster.id, skill: 'grapple', stat: 'hand',
      die, modifier, rolled, difficulty, success });
    return success;
  }
  private static harm(target: Fighter, strike: NonNullable<Condition['strike']>, id: string, context: EffectContext) {
    const { damageType, amount } = strike, engine = Effecting.given;
    const rolled = context.expressions!.harm(amount, engine.context(context.actor!, context.castingLevel));
    engine.apply({ kind: 'damage', damageType, amount, target: 'enemy', triggers: false }, target, rolled,
      { ...context, spell: true, source: { kind: 'ability', id } });
  }
}
