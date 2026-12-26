import { Conditions } from '../ports/conditions';
import { CharacterFacts } from './character-facts';
import { Identities } from './identities';
import { Callings } from '../ports/callings';
import { CastingLevel } from './casting-level';
import type { Attribute } from './catalog-schema';
import type { Fighter } from '../model';

// The values an actor's expressions read (Effects.context): Orsino's #str, #wis are the record's scores; #level is
// the level it stands at, #hitDice its source Hit Dice, #castingLevel the level it casts at (see CastingLevel),
// #castingScore the score it casts with (its calling's: a mage's Intelligence, a bard's Charisma; for a calling that
// casts nothing, or a kind of no calling, Charisma, as the SRD's spell-like abilities read it), #bonusSpellDC what its
// gear and conditions add to its spells' difficulty, and #shield how much harder to hit the shield it bears makes it.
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
  static hitDice(actor: Fighter): number { return CharacterFacts.given.hitDice(actor); }
  static scores(fighter: Fighter, m: Partial<Record<Attribute, number>> = {}): Record<Attribute, number> {
    const out = {} as Record<Attribute, number>;
    for (const a of ActorValues.attributes) { out[a] = Math.max(1, fighter[a] + (m[a] ?? 0)); }
    for (const s of fighter.statuses) {
      const fixed = Conditions.of(s.id)?.fixes;
      if (fixed) { Object.assign(out, fixed); }
    }
    return out;
  }
  static of(actor: Fighter, bonusSpellDC: number): Record<string, number> {
    const hitDice = this.hitDice(actor);
    return { strength: actor.strength, dexterity: actor.dexterity, intelligence: actor.intelligence,
      wisdom: actor.wisdom, constitution: actor.constitution, charisma: actor.charisma, hp: actor.hp,
      maxHp: actor.maxHp, mana: actor.mana, level: actor.level, hitDice, castingLevel: CastingLevel.of(actor, hitDice),
      castingScore: actor[this.castsWith(actor.classId)], bonusSpellDC, shield: actor.equipment?.shield ?? 0 };
  }
  static castsWith(classId: string | undefined): Attribute {
    return (classId ? Callings.of(Identities.given.resolve('classes', classId))?.spellcasting?.attribute : undefined) ?? 'charisma';
  }
}
