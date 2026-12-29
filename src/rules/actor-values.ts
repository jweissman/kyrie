import type { Modifiers } from './modifiers';
import { Bestiary } from '../ports/bestiary';
import { Conditions } from '../ports/conditions';
import { CharacterFacts } from './character-facts';
import { Identities } from './identities';
import { Callings } from '../ports/callings';
import { CastingLevel } from './casting-level';
import type { Attribute } from './catalog-schema';
import type { Fighter } from '../model';

// The values an actor's expressions read (Effects.context): Orsino's #str, #wis are the record's scores; #level is
// the level it stands at, #hitDice its source Hit Dice, #castingLevel the level it casts at (see CastingLevel),
// #castingScore is the effective score for the calling, such as Intelligence for a mage or Charisma for a bard.
// Innate powers use Charisma. Gear and conditions contribute #bonusSpellDC. A shield supplies #shield.
export class ActorValues {
  // The six qualities, in the order a creature's record keeps them (CreatureSchema.attributes).
  static readonly attributes: Attribute[] = [
    'strength', 'dexterity', 'intelligence', 'wisdom', 'constitution', 'charisma',
  ];
  // Where a quality's score stands on its scale of four words, from nought (QualityWords): under 10 the first, 10 to 13
  // (a check's modifier of 0 or 1) the second, 14 to 17 the third, 18 and over the fourth.
  static step(score: number): number {
    const modifier = Math.floor((score - 10) / 2);
    return modifier < 0 ? 0 : modifier < 2 ? 1 : modifier < 4 ? 2 : 3;
  }
  // The value of a persona's word that a score is, on its scale of 1 to 6: a step for each of its modifier, so that its
  // four words fall where step's do.
  static graded(score: number): number { return Math.min(6, Math.max(1, Math.floor((score - 10) / 2) + 2)); }
  static hitDice(actor: Fighter): number { return CharacterFacts.given.hitDice(actor); }
  static body(base: Record<Attribute, number>, conditions: readonly { id: string }[]) {
    for (const s of conditions) {
      const breed = Conditions.of(s.id)?.form?.breed;
      if (breed) {
        const { strength, dexterity, constitution } = Bestiary.variations[breed]!.scores!;
        return { strength, dexterity, constitution, intelligence: base.intelligence, wisdom: base.wisdom,
          charisma: base.charisma };
      }
    }
    return base;
  }
  static scores(fighter: Fighter, m: Partial<Record<Attribute, number>> = {}): Record<Attribute, number> {
    const out = {} as Record<Attribute, number>, body = this.body(fighter, fighter.statuses);
    for (const a of ActorValues.attributes) {
      out[a] = Math.max(1, body[a] + (m[a] ?? 0));
    }
    for (const s of fighter.statuses) {
      const fixed = Conditions.of(s.id)?.fixes;
      if (fixed) { Object.assign(out, fixed); }
    }
    return out;
  }
  static of(actor: Fighter, modifiers: Modifiers): Record<string, number> {
    const hitDice = this.hitDice(actor), key = this.castsWith(actor.classId);
    // A temporary enhancement or a fixed score affects spell saves without rewriting the base scores.
    const castingScore = modifiers.attributes?.[key] || actor.statuses.some(s => Conditions.of(s.id)?.fixes?.[key])
      ? this.scores(actor, modifiers.attributes)[key] : actor[key];
    const body = this.body(actor, actor.statuses);
    return { strength: body.strength, dexterity: body.dexterity, intelligence: actor.intelligence,
      wisdom: actor.wisdom, constitution: body.constitution, charisma: actor.charisma, hp: actor.hp,
      maxHp: actor.maxHp, mana: actor.mana, level: actor.level, hitDice, castingLevel: CastingLevel.of(actor, hitDice),
      castingScore, bonusSpellDC: modifiers.bonusSpellDC ?? 0, shield: actor.equipment?.shield ?? 0 };
  }
  static castsWith(classId: string | undefined): Attribute {
    return (classId ? Callings.of(Identities.given.resolve('classes', classId))?.spellcasting?.attribute : undefined) ?? 'charisma';
  }
}
