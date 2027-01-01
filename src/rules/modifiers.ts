import { SaveProgression } from './save-progression';
import type { Attribute } from './catalog-schema';

// Something a condition does at the end of its holder's turn: Orsino's onTurnEnd damage or heal.
// triggers: false, its harm sets off no condition by its kind (see Effect's).
export interface Periodic { kind: 'damage' | 'heal'; amount: string; damageType?: string; triggers?: false;
  targetTrait?: string; watchAmount?: string }

// Orsino's StatusModifications, restricted to the keys Kyr executes. Keys keep Orsino's names and signs: `ac` is added
// to armour class, which is better when lower (Orsino's dodge is ac -2); every other number is better when higher.
// Conditions, traits, equipment and a creature's kind all contribute through this one vocabulary.
// Bonuses Orsino evaluates with Deem at each use may be dice ("1d4"); sums of dice are kept as one expression.
export type Dice = number | string;
// A reduction laid on its holder: so much off each blow, unless the attack carries a tag that passes it. And three
// things it may say besides (the laboratory of virtues, OR-11940), which nothing in play says yet, nor the sheet tells
// (PoolsTold):
// - to: the kinds of harm it answers, where that is not blows alone (all: whatever comes, harm put off among it);
// - least: what it leaves of a harm that was more. Three off and never less than one is amount 3, least 1; a cap of
//   eight on each blow is an amount past any blow's, least 8;
// - spentBy: harm, the amount its condition was laid with is how many harms it answers, one spent by each it takes
//   anything from, and it ends with the last (a parry of two blows); unsaid, that amount is the points it stops.
export interface LaidReduction { amount: number; unless?: string[]; to?: string[]; least?: number; spentBy?: 'harm' }
export interface Modifiers {
  toHit?: number; ac?: number; evasion?: number;
  // An enhancement of its holder's natural armour (Barkskin's): its hide made harder, never beside the hide it has
  // already, the better counting (the SRD's enhancement bonus to natural armour: see Fighting.armorClass).
  hide?: number; bonusDamage?: Dice; bonusMeleeDamage?: Dice;
  damageReduction?: number; criticalRangeIncrease?: number; initiative?: number; allRolls?: number;
  saveVersusAll?: number; saves?: Record<string, number>; attributes?: Partial<Record<Attribute, number>>;
  // The share of a blow its holder sends back on whoever dealt it (Orsino's reflect).
  reflectDamagePercent?: number;
  turnOnSave?: boolean; reflectSpellChance?: number; spellSaveDamage?: Dice;
  resistances?: Record<string, number>; immune?: string[]; noActions?: boolean; noSpellcasting?: boolean;
  bonusHealing?: Dice; bonusSpellDC?: number; onTurnEnd?: Periodic[];
  // What stands before its holder's hit points, thrown as the condition is laid (see Pools): a barrier, until its
  // holder's next turn; an absorption against each kind of harm it names; and temporary hit points.
  barrier?: string; absorbs?: Record<string, string>; tempHp?: string;
  // Figments that take blows meant for their holder, thrown as the condition is laid (see Images).
  images?: string;
  // Added to the harm of every spell its bearer casts (Orsino's bonusSpellDamage: a singing stone's one).
  bonusSpellDamage?: number;
  // Orsino's turn structure: actions a turn beyond the one (haste +1, slow −1, never fewer than one); acting at random
  // (confused); taking the other side (charmed); and control passing to the other side (dominated).
  extraAttacksPerTurn?: number; randomActions?: boolean; changeAllegiance?: boolean; controlledActions?: boolean;
  // An armour of force (the SRD's Mage Armor, case 22): body armour of that much where it is better than what is worn,
  // never added to it; of two, the better (see Fighting.armorClass).
  force?: number;
  // Concealment (the SRD's, srd-proving-cases.md case 57): the chance in a hundred that a blow which lands at its
  // holder misses after all (Blur's 20, Darkness's), thrown after the hit; of two sources, the better, never summed.
  concealment?: number;
  // Worked out as a fighter's are gathered, never written in a catalog (ModifierSet.twice).
  savesTwice?: Record<string, number>;
  rangedConcealment?: number; noMissiles?: boolean;
  // A flat resistance to a kind of harm (the SRD's Resist Energy, srd-proving-cases.md case 38): that much off each
  // blow of it, after any fraction; of two sources, the better for each kind, never summed (the SRD's rule).
  resist?: Record<string, number>;
  // A reduction of blows laid on its holder (the SRD's Stoneskin, 10/adamantine): that much off each, but one whose tag
  // passes it; of two reductions the better, whatever gives them (see Defenses).
  reduces?: LaidReduction;
  // Orsino's flee status: a foe so marked leaves the fight when the next round begins.
  flee?: boolean;
  // Orsino's invisible: no one picks it out as the one foe they go for, unless they see the invisible (truesight).
  invisible?: boolean; seeInvisible?: boolean; darkvision?: boolean; blindsight?: boolean; ignoreConcealment?: boolean;
  // A lineage's way with the dice and with learning (Orsino's rerollNaturalOnes and xpMultiplier): a natural 1 on a
  // d20 thrown again, once, the second standing (the SRD's halfling luck); experience gained multiplied (1.1: a tenth
  // more).
  rerollNaturalOnes?: boolean; xpMultiplier?: number;
  // The SRD's Blind-Fight: in a melee, a blow lost to concealment is thrown for once more (Fighting.attack). And its
  // Spell Penetration: that much on the caster's throw against a creature's spell resistance (SpellResistance).
  rerollConcealment?: boolean; spellPenetration?: number; missChance?: number; weaponPenalty?: number;
  // How much quicker than their own ordinary pace they go on foot, in hundredths of it, added to whatever else quickens
  // them (Pace): no fight by turns reads it.
  pace?: number;
  // Orsino's untargetable (invulnerable, mazed, time-walking): no one but its holder aims anything at it, nor catches
  // it in what falls on many (see Targeting.candidates).
  untargetable?: boolean;
}
export type DiceModifier = 'bonusDamage' | 'bonusMeleeDamage' | 'bonusHealing' | 'spellSaveDamage';
export type NumericModifier = 'toHit' | 'ac' | 'hide' | 'evasion' | 'damageReduction' | 'criticalRangeIncrease' | 'initiative'
  | 'allRolls' | 'saveVersusAll' | 'bonusSpellDC' | 'bonusSpellDamage' | 'extraAttacksPerTurn' | 'reflectDamagePercent'
  | 'spellPenetration' | 'missChance' | 'weaponPenalty' | 'pace';
export type FlagModifier = 'noActions' | 'noSpellcasting' | 'randomActions' | 'changeAllegiance' | 'controlledActions'
  | 'noMissiles' | 'flee' | 'invisible' | 'seeInvisible' | 'darkvision' | 'blindsight' | 'ignoreConcealment'
  | 'rerollNaturalOnes' | 'untargetable'
  | 'turnOnSave' | 'rerollConcealment';

export class ModifierSet {
  static readonly numeric: NumericModifier[] = ['toHit', 'ac', 'hide', 'evasion', 'damageReduction', 'criticalRangeIncrease',
    'initiative', 'allRolls', 'saveVersusAll', 'bonusSpellDC', 'bonusSpellDamage', 'extraAttacksPerTurn',
    // Orsino's reflect: the share of a blow (0.25, 0.5, 0.75) its holder sends back on whoever dealt it.
    'reflectDamagePercent', 'spellPenetration', 'missChance', 'weaponPenalty', 'pace'];
  static readonly dice: DiceModifier[] = ['bonusDamage', 'bonusMeleeDamage', 'bonusHealing', 'spellSaveDamage'];
  static readonly broadSaves: readonly string[] = SaveProgression.kinds;
  static readonly flags: FlagModifier[] = ['noActions', 'noSpellcasting', 'randomActions', 'changeAllegiance',
    'controlledActions', 'noMissiles', 'flee', 'invisible', 'seeInvisible', 'darkvision', 'blindsight', 'ignoreConcealment',
    'rerollNaturalOnes', 'untargetable',
    'turnOnSave', 'rerollConcealment'];
  static readonly keys = [...ModifierSet.numeric, ...ModifierSet.dice, ...ModifierSet.flags, 'saves', 'attributes',
    'resistances', 'immune', 'barrier', 'absorbs', 'tempHp', 'reduces', 'onTurnEnd', 'force', 'resist', 'images',
    'concealment', 'rangedConcealment', 'reflectSpellChance',
    'xpMultiplier'];
  // Orsino's gatherEffects: numbers add, maps add per key, flags and lists accumulate.
  static sum(list: Modifiers[]): Modifiers {
    const out: Modifiers = {};
    for (const m of list) {
      for (const key of ModifierSet.numeric) {
        if (m[key] !== undefined) { out[key] = (out[key] ?? 0) + m[key]; }
      }
      for (const key of ModifierSet.dice) {
        const v = m[key], prior = out[key];
        if (v === undefined) { continue; }
        out[key] = prior === undefined ? v : typeof prior === 'number' && typeof v === 'number' ? prior + v
          : `${String(prior)} + ${String(v)}`;
      }
      for (const key of ['saves', 'attributes', 'resistances'] as const) {
        for (const [k, v] of Object.entries(m[key] ?? {})) {
          const map = (out[key] ??= {}) as Record<string, number>;
          map[k] = (map[k] ?? 0) + (v as number);
        }
      }
      if (m.immune?.length) { out.immune = [...new Set([...out.immune ?? [], ...m.immune])]; }
      for (const key of ModifierSet.flags) { if (m[key]) { out[key] = true; } }
      if (m.onTurnEnd?.length) { out.onTurnEnd = [...out.onTurnEnd ?? [], ...m.onTurnEnd]; }
      if (m.force !== undefined) { out.force = Math.max(out.force ?? 0, m.force); }
      // Multipliers of experience compound (two of a tenth more come to 1.21), as Orsino's one would were there two.
      if (m.xpMultiplier !== undefined) { out.xpMultiplier = (out.xpMultiplier ?? 1) * m.xpMultiplier; }
      if (m.reflectSpellChance !== undefined) {
        out.reflectSpellChance = Math.max(out.reflectSpellChance ?? 0, m.reflectSpellChance);
      }
      if (m.concealment !== undefined) { out.concealment = Math.max(out.concealment ?? 0, m.concealment); }
      if (m.rangedConcealment !== undefined) {
        out.rangedConcealment = Math.max(out.rangedConcealment ?? 0, m.rangedConcealment);
      }
      if (m.reduces && m.reduces.amount > (out.reduces?.amount ?? 0)) { out.reduces = m.reduces; }
      for (const [k, v] of Object.entries(m.resist ?? {})) { (out.resist ??= {})[k] = Math.max(out.resist[k] ?? 0, v); }
    }
    return out;
  }
  // What one source gives a broad save it gives by its kinds as well (Orsino's sturdy: +1 to every kind, will among
  // them), by the broad and the kind: a save of that kind counts it once, not as both (Effects.saveModifier).
  static twice(list: Modifiers[]): Record<string, number> {
    const out: Record<string, number> = {};
    for (const { saves } of list) {
      for (const broad of ModifierSet.broadSaves.filter(b => saves?.[b])) {
        for (const kind of Object.keys(saves!).filter(k => k !== broad)) {
          out[`${broad}:${kind}`] = (out[`${broad}:${kind}`] ?? 0) + saves![broad]!;
        }
      }
    }
    return out;
  }
  // Only numbers and numeric maps supported by ConditionAmount may vary with the amount held.
  static uncounted(m: Modifiers | undefined): string[] {
    const counted = ['attributes', 'saves', 'resist', ...ModifierSet.numeric];
    return Object.entries(m ?? {}).filter(([k, v]) => !counted.includes(k)
      && !(ModifierSet.dice.includes(k as DiceModifier) && typeof v === 'number')).map(([k]) => k);
  }
  static validate(m: Modifiers, where: string, vocabulary: { saveKinds: string[]; damageTypes: string[] }) {
    for (const key of Object.keys(m)) {
      if (!ModifierSet.keys.includes(key)) { throw new Error(`${where}: unknown modifier ${key}`); }
    }
    for (const key of ModifierSet.numeric) {
      if (m[key] !== undefined && !Number.isFinite(m[key])) { throw new Error(`${where}: ${key} must be a number`); }
    }
    if (m.missChance !== undefined && (m.missChance < 0 || m.missChance > 100)) {
      throw new Error(`${where}: missChance must be a percentage`);
    }
    if (m.rangedConcealment !== undefined
      && !(Number.isFinite(m.rangedConcealment) && m.rangedConcealment >= 0 && m.rangedConcealment <= 100)) {
      throw new Error(`${where}: rangedConcealment must be a percentage`);
    }
    if (m.xpMultiplier !== undefined && !(Number.isFinite(m.xpMultiplier) && m.xpMultiplier > 0)) {
      throw new Error(`${where}: xpMultiplier must be a positive number`);
    }
    for (const key of ModifierSet.dice) {
      const v = m[key];
      if (v !== undefined && !(Number.isFinite(v) || (typeof v === 'string' && v.trim()))) {
        throw new Error(`${where}: ${key} must be a number or dice`);
      }
    }
    for (const kind of [...Object.keys(m.saves ?? {}), ...m.immune ?? []]) {
      if (!vocabulary.saveKinds.includes(kind)) { throw new Error(`${where}: unknown save category ${kind}`); }
    }
    for (const [type, value] of Object.entries(m.resistances ?? {})) {
      if (type !== 'all' && !vocabulary.damageTypes.includes(type)) { throw new Error(`${where}: unknown damage type ${type}`); }
      // Orsino allows resistances beyond ±1: above 1 still leaves nothing, below −1 multiplies the damage further.
      if (!Number.isFinite(value)) { throw new Error(`${where}: resistance must be a number`); }
    }
    for (const [type, value] of Object.entries(m.resist ?? {})) {
      if (!vocabulary.damageTypes.includes(type) || !Number.isSafeInteger(value) || value <= 0) {
        throw new Error(`${where}: a flat resistance is a whole number off a known harm`);
      }
    }
    ModifierSet.pools(m, where, vocabulary.damageTypes);
    for (const p of m.onTurnEnd ?? []) {
      if ((p.watchAmount !== undefined && (typeof p.watchAmount !== 'string' || !p.watchAmount.trim()))
        || (p.targetTrait !== undefined && (typeof p.targetTrait !== 'string' || !p.targetTrait.trim()))
        || !['damage', 'heal'].includes(p.kind) || typeof p.amount !== 'string' || !p.amount.trim()
        || (p.kind === 'damage' && (!p.damageType || !vocabulary.damageTypes.includes(p.damageType)))) {
        throw new Error(`${where}: invalid turn-end effect`);
      }
    }
  }
  // What it puts before its holder's hit points (Pools), each a formula, and what it takes off a blow (Defenses).
  private static pools(m: Modifiers, where: string, harms: readonly string[]): void {
    for (const text of [m.barrier, m.tempHp, ...Object.values(m.absorbs ?? {})]) {
      if (text !== undefined && !(typeof text === 'string' && text.trim())) {
        throw new Error(`${where}: what stands before its hit points is a formula`);
      }
    }
    const strange = Object.keys(m.absorbs ?? {}).find(type => !harms.includes(type));
    if (strange) { throw new Error(`${where}: unknown damage type ${strange}`); }
    if (m.reduces && !(Number.isSafeInteger(m.reduces.amount) && m.reduces.amount > 0)) {
      throw new Error(`${where}: a reduction is a whole number off each blow`);
    }
    const { least = 0, to = [], spentBy = 'harm' } = m.reduces ?? {};
    if (!Number.isSafeInteger(least) || least < 0 || (spentBy as string) !== 'harm'
      || to.some(type => type !== 'all' && !harms.includes(type))) {
      throw new Error(`${where}: a reduction leaves a whole number, answers known harms and is spent by harm`);
    }
  }
}
