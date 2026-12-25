import { Traits } from './traits';

// The role a person has at heart, one of sixteen, four to each temperament (eco's archetypes; the owner, 24 December:
// "We could also have traits for the archetypes"; OR-11095, DR-394): drawn with the rest of them by the generation
// setting's `person` template (data/generation/tables/persona.json's personaRole), kept on their record as it was drawn
// (Creature.role), and never read back from their two highest words. The same sixteen the world's people have
// (data/rules/bonds.kyr's roleOf). What a role lets its holder do is a perk of Mercy's that nobody is offered
// (data/rules/perks.mercy: born_provider), held from the start by whoever has the role, and read here, not kept beside.
export class Roles {
  static readonly all: readonly string[] = ['champion', 'healer', 'teacher', 'counselor', 'inventor', 'architect',
    'fieldmarshal', 'mastermind', 'performer', 'composer', 'persuader', 'crafter', 'provider', 'protector',
    'supervisor', 'inspector'];
  // The role that a role of the shared rules is (bonds.kyr's role_healer).
  static of(entity: string | undefined): string | undefined { return this.all.find(r => entity === `role_${r}`); }
  static valid(role: unknown): boolean { return typeof role === 'string' && this.all.includes(role); }
  // The perk a role holds, by its id; none for a role that has none yet.
  static perk(role: string | undefined): string | undefined {
    const id = role && `born_${role}`;
    return id && Traits.of(id) ? id : undefined;
  }
  // What one of the company does in a fight by their role (a protector's Stand Between), never learnt by it: the
  // world's others are what their calling makes them there.
  static grants(role: string | undefined): readonly string[] {
    const id = this.perk(role);
    return id ? Traits.of(id)?.grants?.abilities ?? [] : [];
  }
  // The role as it is said of somebody.
  static named(role: string): string { return role === 'fieldmarshal' ? 'field marshal' : role; }
}
