import { Persona } from '../ports/persona';
import { ActorValues } from './actor-values';
import { PartyCapabilities } from './party-capabilities';
import type { PerkCondition } from 'kyr-lang';
import type { Attribute, Creature } from '../creature';
import type { Trait } from './catalog-schema';

// The words of a person that are the company's, not their own: its wealth (its coin) and its sway (its station), as
// the world holds them and their page says them (PersonaFacts.company).
export type CompanyWords = Partial<Record<'wealth' | 'sway', number>>;
// A perk that is a trait's (OR-11094, DR-394; the owner, 28 December: "give a perk for each personality trait in the
// big eco matrix"): one offered where a word of the person's stands in its scale's upper half, a persona word of four
// or more (`offered when cunning >= 4`), or, for the six words a quality's score says (QualityWords.faculty: brawn is
// strength's), that quality at fourteen or more. Read from the condition alone, never declared. One of a level's
// perks is a trait's, where the person has one (Advancement.perksOffered).
export class TraitPerks {
  static quality(name: string): Attribute | undefined { return ActorValues.attributes.find(a => a === name); }
  // The condition that makes a perk a trait's: the word it comes from.
  static of(t: Trait | undefined): PerkCondition | undefined {
    return t?.category === 'perk' ? this.from(t.perk?.offered) : undefined;
  }
  static from(offered: NonNullable<Trait['perk']>['offered']): PerkCondition | undefined {
    return (Array.isArray(offered) ? offered : [])
      .find(c => c.kind === 'quality' && c.compare === '>=' && this.step(c.values[0]!, c.n!) >= 2);
  }
  // Where a value stands on its word's scale of four, from nought: a quality's score, or a persona word of 1 to 6.
  private static step(name: string, value: number): number {
    return this.quality(name) ? ActorValues.step(value) : Persona.step(value);
  }
  // What a condition that names a quality or a word is read of: none for one who has no persona.
  static value(c: Creature, name: string, company: CompanyWords = {}): number | undefined {
    const quality = this.quality(name);
    if (quality) { return c.base[quality]; }
    return c.persona ? { ...Persona.unpack(c.persona), ...company }[name] : undefined;
  }
  // How strongly a person has the word a perk comes from, for the strongest to come first.
  static strength(c: Creature, t: Trait, company: CompanyWords = {}): number {
    const name = this.of(t)!.values[0]!;
    return this.step(name, this.value(c, name, company) ?? 0);
  }
  // Whether a perk would give this person anything: not one that only teaches what they know already, by their work,
  // their calling or a perk they hold (a warrior has brawn); nor a trait's that would raise a score beside and
  // give them nothing new to do. One that a check of theirs never fails after gives them that, skilled or not.
  static adds(c: Creature, t: Trait): boolean {
    if (!t.skills?.length || t.skills.some(s => !PartyCapabilities.knows(s, c))) { return true; }
    return !!t.automaticChecks?.length
      || !this.of(t) && [t.perks, Object.keys(t.checks ?? {}), Object.keys(t.modifiers)].some(x => !!x?.length);
  }
}
