import { SpellModes } from '../rules/spell-modes';
import { Volley } from '../rules/volley';
import { Conditions } from '../ports/conditions';
import { WeaponMagic } from '../rules/weapon-magic';
import type { Area, ArenaAbility, Effect, Save } from 'kyr-lang';
import { Positions } from '../rules/positions';
import { Targeting } from '../rules/targeting';

// The targets and saves of an ability belong to the whole sequence of effects.
export class EffectSummary {
  static damageType(e: Effect) {
    if (e.kind === 'damage' && e.divineHalf) { return `half ${e.damageType}, half divine`; }
    return e.kind === 'damage' || e.kind === 'drain' ? e.damageType : undefined;
  }
  static outcome(save: Save): string {
    if (save.lesserStatus && save.lesser === 1) {
      const name = Conditions.exact(save.lesserStatus)?.name ?? save.lesserStatus;
      return `leaves the target ${name.toLowerCase()} for one round`;
    }
    if (save.leaveOne) { return 'halves damage and leaves at least one hit point'; }
    if (save.success === 'half') { return 'halves it'; }
    if (save.lesser) { return `shortens it to ${save.lesser === 1 ? 'a round' : `${save.lesser} rounds`}`; }
    return 'avoids it';
  }
  // The condition alone omits the borrowed action or the choice of bodies.
  private static special(id: string) {
    return SpellModes.change(id) || SpellModes.summit(id) || id === 'celerity';
  }
  static detailed(ability: ArenaAbility) {
    if (this.special(ability.id)) { return true; }
    return Targeting.wounds(ability.effects) || !!Volley.burst(ability.effects, ability.area)
      || ability.effects.some(e => e.kind === 'dismiss' || e.rolledHitDice || e.targetHp);
  }
  // The short effect template cannot express a group limit, alternate harm, a conditional escape or what seeing
  // through a shadow leaves of it.
  static complex(ability: ArenaAbility): boolean {
    if (this.special(ability.id)) { return true; }
    return !!Volley.burst(ability.effects, ability.area) || !!(ability.world && ability.spell)
      || (ability.effects[0]?.kind === 'enervate' && Targeting.wounds(ability.effects))
      || !!ability.spell?.sustain || !!ability.spell?.zoneDuration || !!ability.spell?.shadow
      || ability.effects.some(e =>
        (e.kind === 'remove' && e.dispel && e.dispel !== true) || e.targetHitDice?.casterMinus !== undefined ||
        e.save?.lesserStatus || e.rolledHitDice ||
        (e.kind === 'apply' && (Conditions.of(e.status)?.strike || Conditions.of(e.status)?.interposes
          || Conditions.of(e.status)?.hooks?.onAttackResolved || Conditions.of(e.status)?.pursuit
          || Conditions.of(e.status)?.stopsSpell !== undefined)) ||
        WeaponMagic.binds(e) || e.group || 'against' in e || 'survive' in e || 'escape' in e || e.targetWithoutRace);
  }
  // Whom an area catches where it is aimed (see Positions).
  static readonly areas: Record<Area, string> = {
    burst: 'everyone but you where it bursts, friend or foe',
    cone: 'everyone between you and where it is aimed, friend or foe',
    line: 'the one it is aimed at, and the first in each place its line crosses before and beyond, friend or foe',
  };
  // A single roll per target can protect against several effects. Say the outcome once, beside the whole spell.
  static shared(ability: ArenaAbility): string | undefined {
    const { effects, resist } = ability;
    if (!resist || effects.length < 2 || effects[0]!.onResist !== 'half') { return; }
    const rest = effects.slice(1), save = resist.kind.charAt(0).toUpperCase() + resist.kind.slice(1);
    if (rest.every(e => e.onResist === 'half')) {
      return 'one ' + save + (rest.length === 1 ? ' save halves both amounts' : ' save halves each amount');
    }
    if (rest.every(e => e.onResist === 'negate')) {
      return 'one ' + save + ' save halves the damage and prevents the other effects';
    }
    return;
  }
  static of(ability: ArenaAbility, render: (effect: Effect, target: boolean | string) => string): string {
    // Enemies drawn at random are drawn once: a later effect falls on the same ones; one enemy or ally, named once, is
    // "it" after.
    if (Targeting.positive(ability.effects)) { return ability.description ?? ability.name; }
    if (Targeting.wounds(ability.effects)) {
      const [harm, cure] = ability.effects, mass = harm!.target === 'enemies';
      if (cure?.target === 'enemy') { return ability.description ?? 'Harm a living foe or frighten an undead foe'; }
      if (harm?.kind === 'enervate') { return ability.description ?? 'Drain levels or fortify an undead ally'; }
      const hurt = render({ ...harm!, targetTrait: undefined, touch: undefined },
        mass ? 'living enemies' : 'a living enemy on a melee touch');
      const heal = render({ ...cure!, targetTrait: undefined }, mass ? 'undead allies' : 'an undead ally');
      return mass ? `${hurt} and ${heal}, up to one creature per caster level in encounter order` : `${hurt} or ${heal}`;
    }
    const area = Positions.area(ability), shared = this.shared(ability);
    const parts = ability.effects.map((e, i) => {
      const before = ability.effects.slice(0, i).some(p => p.target === e.target);
      const target = area && Positions.spread(e) ? before ? 'each caught' : this.areas[area]
        : e.target === 'random enemies' ? before
          : before && e.target === 'enemy' ? 'it' : before && e.target === 'ally' ? 'that ally' : false;
      return render(shared ? { ...e, onResist: undefined } : e, target);
    });
    if (!shared) { return parts.join('; '); }
    return parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1)! + ' (' + shared + ')';
  }
}
