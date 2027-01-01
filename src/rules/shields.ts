import type { EffectContext } from '../effect-context';
import type { Bearing } from '../item-catalog';
import type { Fighter } from '../model';
import { Effecting } from './effecting';
import { Fighting, type AttackRoll, type Combatant } from './fighting';

// What a blow does to what it strikes, and to the shield that turned it (OR-14307).
//
// The books have two ways for a shield to be harmed. The SRD's is a blow aimed at it (Sunder), which nobody in Kyrie
// has; the older books' is a blow that the shield alone turned, one that would have landed had it not been there. This
// takes the second, for it asks nothing new of whoever strikes, and the shield is harmed by the very blows it is worn
// for. What the blow does to it is the SRD's: the harm of the weapon, less the shield's hardness, and from a thing shot
// or thrown half of it first. But it is never less than one, which is ours and not the books': by hardness alone a
// round shield would stand before rats for ever, and a shield is to be seen to go.
export class Shields {
  // The harm of a weapon's blow, by its dice.
  static harm(actor: Fighter, attacker: Combatant, critical: boolean, context: EffectContext):
    { amount: number; critical: number } {
    const rolled = context.expressions!.number(attacker.weapon.damage,
      () => Effecting.given.context(actor, context.castingLevel));
    const melee = Effecting.given.dice(attacker.modifiers.bonusMeleeDamage, context, actor);
    return Fighting.weaponDamage(attacker, rolled, critical, melee);
  }
  // Whether it was the shield that turned a blow: it missed by no more than the shield adds. Not a blow nobody could
  // have landed (a natural 1), nor one that passed through a likeness or was stepped away from.
  static turned(attacker: Combatant, target: Fighter, roll: AttackRoll): boolean {
    const { shield = 0, bearing } = target.equipment, natural = roll.die - (attacker.modifiers.allRolls ?? 0);
    return !roll.success && !roll.concealment?.missed && !roll.evasion?.evaded && natural > 1
      && !!bearing?.hits && roll.die >= roll.need - shield;
  }
  // A blow that missed, where things wear: struck on the shield, if the shield is what turned it.
  static struck(actor: Fighter, target: Fighter, { attacker, roll }: { attacker: Combatant; roll: AttackRoll },
    context: EffectContext): void {
    if (!context.wears || !this.turned(attacker, target, roll)) { return; }
    const { amount } = this.harm(actor, attacker, false, context), { bearing } = target.equipment;
    const harm = Math.max(1, (attacker.weapon.missile ? Math.floor(amount / 2) : amount) - bearing!.hardness);
    this.wear(target, bearing!, harm);
    context.events.push({ type: 'wear', turn: context.turn, actor: actor.id, target: target.id, detail: bearing!.name,
      item: bearing!.id, amount: harm, left: bearing!.hits });
  }
  // A blow that landed on one who wears what takes the whole of a blow: it does nothing to them, and the thing is gone.
  static spares(actor: Fighter, target: Fighter, context: EffectContext): boolean {
    const { spares } = target.equipment;
    if (!spares) { return false; }
    delete target.equipment.spares; (target.spent ??= []).push(spares.id);
    context.events.push({ type: 'spared', turn: context.turn, actor: actor.id, target: target.id,
      detail: spares.name, item: spares.id });
    return true;
  }
  // So much harm to a shield on the arm: at the last of its hit points it breaks, and its bearer is as they would be
  // without it.
  private static wear(f: Fighter, bearing: Bearing, harm: number): void {
    bearing.hits = Math.max(0, bearing.hits - harm);
    if (bearing.hits) { return; }
    f.equipment.modifiers = bearing.without;
    delete f.equipment.shield;
  }
}
