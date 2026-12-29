import { RuleConstants } from '../ports/rule-constants';
import { Fighting } from './fighting';
import type { Attribute } from './catalog-schema';
import type { Fighter } from '../model';

// A fixed stat block's saves and the bonus its blows are struck at (Statistics.saves, attackBonus: proof-slices.md,
// step 2), as Westernesse rolls them. A save is a d20, the modifier of the score its kind reads, the level, and its
// bonuses (Effects.save); a blow needs thac0(level) less the mark's armour class less its to-hit (Fighting.attack).
// A kind with a fixed stat block (Hit Dice, which no level grows) makes each at the block's number, whatever its
// scores and the level it is met at: no level bonus is added again. A save's family is its score's: Constitution
// and Strength (poison, disease, paralysis) Fortitude, Dexterity Reflex, the rest Will. A blow at the SRD's bonus B
// hits SRD AC A on d20 + B ≥ A. A person's armour class is worked out from what they wear and their Dexterity (10 less
// each), so it is 20 − A, and the block's to-hit is B − ⌊level / 2⌋ (OR-11018: read as 21 − A, every foe's blow had
// landed one time in twenty too seldom). A block's own armour class is written 21 − A: the one better is the SRD's
// first point of attack, which a warrior's level does not give at the first. Ordinary creatures keep the saves and
// blows their level and scores give them.
type Saves = { fortitude: number; reflex: number; will: number };
interface Block { saves?: Saves; attackBonus?: number }
export class FixedStatBlock {
  static readonly families: Record<string, keyof Saves> = { constitution: 'fortitude', strength: 'fortitude',
    dexterity: 'reflex', wisdom: 'will', intelligence: 'will', charisma: 'will' };
  private static readonly blocks = new WeakMap<object, Block | undefined>();
  static of(fighter: Pick<Fighter, 'equipment'>): Block | undefined {
    const body = fighter.equipment?.body;
    if (body === undefined) { throw new Error('A fighter requires its catalog body projection (null for no body)'); }
    if (!body) { return undefined; }
    if (!this.blocks.has(body)) {
      const fixed = body.hitDice && (body.saves || body.attackBonus !== undefined);
      this.blocks.set(body, fixed ? { ...body.saves ? { saves: body.saves } : {},
        ...body.attackBonus !== undefined ? { attackBonus: body.attackBonus } : {} } : undefined);
    }
    return this.blocks.get(body);
  }
  private static fixed(f: Pick<Fighter, 'classId' | 'equipment'>): Block | undefined {
    const block = this.of(f);
    return f.classId ? undefined : block;
  }
  // The bonus to a save of this kind that makes it the block's: none for a creature of a calling, or of a kind without.
  static save(f: Fighter, kind: string) {
    const block = this.fixed(f)?.saves, attribute = RuleConstants.saveKinds[kind] as Attribute;
    if (!block || !attribute) { return 0; }
    // Cancel the printed score's contribution only. A wound or enhancement changes the live roll.
    return block[this.families[attribute]!] - Fighting.statMod(f[attribute]) - f.level;
  }
  // A blow's to-hit from the block's bonus, in place of its score's modifier; for a beast or monster without one, its
  // natural blows at the SRD's rate (natural); undefined for any other creature.
  static toHit(f: Pick<Fighter, 'classId' | 'equipment' | 'level'>, scores?: { strength: number; dexterity: number }):
    number | undefined {
    const bonus = this.fixed(f)?.attackBonus;
    if (bonus !== undefined) { return this.converted(bonus, f.level); }
    return scores ? this.natural(f, scores) : undefined;
  }
  private static converted(bonus: number, level: number): number { return bonus - Math.floor(level / 2); }
  // A beast or monster of no calling strikes with its natural weapons as the SRD's stat blocks do (the danger round of
  // 5 December): its proficiency for its level (2, one more each four levels) and the better of its Strength and
  // Dexterity, never below the score's modifier Orsino's level gives it. Without it a zombie of Strength 10 struck a
  // warrior in mail (AC 18) on 17 or more, a fifth of the time, where the SRD's zombie (+3) hits on 15; a banshee or a
  // spirit, struck by a Strength it has not got, on 18. A person of no calling (a townsman) keeps the blows its
  // scores give it.
  static natural(f: Pick<Fighter, 'classId' | 'equipment' | 'level'>, scores: { strength: number; dexterity: number }):
    number | undefined {
    const body = f.equipment?.body;
    if (f.classId || !body || (body.kind !== 'monster' && body.kind !== 'animal')) { return undefined; }
    const best = Math.max(Fighting.statMod(scores.strength), Fighting.statMod(scores.dexterity));
    const proficiency = 2 + Math.floor((Math.max(1, f.level) - 1) / 4);
    return Math.max(Fighting.statMod(scores.strength), this.converted(proficiency + best, f.level));
  }
}
