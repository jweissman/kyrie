import type { EffectContext } from '../effect-context';
import { Identities } from './identities';
import { Traits } from '../ports/traits';
import type { Bonuses, Perk, Triggers } from './catalog-schema';

// Where and with what a perk is asked about: the holder's environment and wielded weapon.
export interface PerkContext {
  environment?: string; weapon?: { weight?: string; missile?: boolean; kind?: string }; armor?: { type?: string };
}
// The perks of the traits a creature holds (a party formation's, a class feature's) that hold where it is, and what
// they give beyond modifiers: triggers (on a kill, on a level) and standing bonuses (longer statuses, more gold).
export class Perks {
  // Spell duration is counted in turns. A flame on the world clock gains six watches per hour of light.
  static duration(context: EffectContext, flame: boolean, worldTime: boolean): number {
    const caster = context.actor;
    if (!caster || context.aim?.caught || context.storedSpell) { return 0; }
    const at = { environment: caster.environment };
    return (context.spellProfile?.instantaneous ? 0 : Perks.bonus(caster.traits, 'spellDuration', at))
      + (flame ? Perks.bonus(caster.traits, 'light', at) * (worldTime ? 6 : 1) : 0);
  }
  static of(traits: string[] | undefined, at: PerkContext = {}): Perk[] {
    return [...new Set(traits ?? [])].flatMap(id => Traits.of(Identities.given.resolve('traits', id))?.perks ?? [])
      .filter(p => !(p.environment || p.weapon || p.armor) || Perks.holds(p, at));
  }
  // Whether a conditional perk holds: its environment is where the holder is; its weapon is the kind wielded (Orsino
  // declares a melee condition but checks only weight; Kyr checks both), or one shot or thrown where it asks for one.
  static holds(perk: Perk, at: PerkContext): boolean {
    if (perk.environment && perk.environment !== at.environment) { return false; }
    if (perk.weapon?.weight && perk.weapon.weight !== at.weapon?.weight) { return false; }
    if (perk.weapon?.kind && perk.weapon.kind !== at.weapon?.kind) { return false; }
    if (perk.armor?.type && perk.armor.type !== at.armor?.type) { return false; }
    if (perk.weapon?.type === 'ranged' && !at.weapon?.missile) { return false; }
    return !(perk.weapon?.type === 'melee' && at.weapon?.missile);
  }
  // A bonus summed over the perks that hold; a multiplier is the largest one (one source of more gold, not several).
  static bonus(traits: string[] | undefined, key: keyof Omit<Bonuses, 'abilityDamage'>, at: PerkContext = {}): number {
    const values = this.of(traits, at).map(p => p.bonuses?.[key]).filter((v): v is number => v !== undefined);
    if (key === 'goldMultiplier') { return values.length ? Math.max(...values) : 1; }
    return values.reduce((a, b) => a + b, 0);
  }
  // How much more one ability's damage is: Orsino's backstabMultiplier for backstab.
  static abilityDamage(traits: string[] | undefined, ability: string, at: PerkContext = {}): number {
    return this.of(traits, at).reduce((m, p) => m * (p.bonuses?.abilityDamage?.[ability] ?? 1), 1);
  }
  static triggers<K extends keyof Triggers>(traits: string[] | undefined, key: K, at: PerkContext = {}):
    NonNullable<Triggers[K]>[number][] {
    return this.of(traits, at).flatMap(p => (p.triggers?.[key] ?? []) as NonNullable<Triggers[K]>[number][]);
  }
}
