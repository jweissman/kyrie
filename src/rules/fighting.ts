import type { Modifiers } from './modifiers';
import type { Effect } from 'kyr-lang';
import { Defenses, type Defense, type Mitigated } from './defenses';

export interface WeaponProfile {
  keen?: true; disruption?: { level: number; difficulty: number };
  instance?: string; enhancement?: number;
  id: string; name: string; damage: string; type: string; missile?: boolean; intercept?: boolean; natural?: boolean;
  // Light, medium or heavy: what a perk for a kind of weapon (a knight's heavy hand) reads; and what kind of weapon it
  // is (a bow, a blade), as a fight tells its blow coming (see Telegraph).
  weight?: string; kind?: string;
  // A lesser blow of a kind's routine (a dragon's claws beside its bite): its own dice, without the strength behind
  // the kind's own weapon, as the old games give a dragon's claws a die and its bite the weight.
  lesser?: boolean;
  // A secondary natural attack made at the subject's own base attack bonus.
  secondary?: true;
  // What its blow carries beside its damage type (silver, magic), for a defense it passes.
  tags?: string[];
  // false: its blow sets off nothing by its damage type (WeaponStats.triggers: an unarmed strike's).
  triggers?: false;
  // What a blow of it carries when it lands (its kind's riders: a ghoul's bite paralyses).
  onHit?: Effect[];
  // A fixed routine's individual ascending attack bonus and signed damage bonus, not added to its scores.
  attackBonus?: number; rend?: string;
  damageBonus?: number;
}
// What the attack roll reads about one combatant: level, effective scores, equipment and gathered modifiers.
export interface Combatant {
  id?: string; shieldedFromMe?: string[];
  level: number; strength: number; dexterity: number; armorAc: number; weapon: WeaponProfile; modifiers: Modifiers;
  // Its natural armour, its hide (a lizardfolk's scales): beside what it wears.
  hide?: number;
  // A fixed stat block's to-hit, in place of its score's modifier (FixedStatBlock).
  fixedToHit?: number;
}
export interface AttackRoll {
  die: number; need: number; toHit: number; armorClass: number; success: boolean; critical: boolean;
  evasion?: { die: number; need: number; evaded: boolean };
  // The concealment's throw (d100 at or under its chance misses), when the defender had some and the blow landed.
  concealment?: { die: number; chance: number; missed: boolean; rangedWard?: true };
}

// Orsino's Fighting rules (src/orsino/rules/Fighting.ts), with Orsino's numbers, but the ability modifier: the SRD's.
export class Fighting {
  // The SRD's ability modifier, ⌊(score − 10) / 2⌋ (9 → −1, 11 → 0, 15 → +2), in a fight as in a check (OR-1396):
  // Orsino's rounded half up (9 → 0, 11 → +1, 15 → +3).
  static statMod(score: unknown): number {
    if (typeof score !== 'number' || !Number.isSafeInteger(score) || score < 1) {
      throw new Error('statMod expects a positive integer ability score');
    }
    return Math.floor((score - 10) / 2);
  }
  static thac0(level: number): number { return 20 - Math.floor(level / 2); }
  static maxSpellLevel(level: number): number { return Math.ceil(level / 2); }
  // Orsino rolls through Commands.roll, which adds allRolls to the natural die and floors the result at 1.
  // A natural 1 is thrown again, once, by one whose luck rerolls it (Modifiers.rerollNaturalOnes).
  static d20(roll: () => number, modifiers: Modifiers): number {
    return Math.max(1, this.natural(roll, modifiers) + (modifiers.allRolls ?? 0));
  }
  static natural(roll: () => number, modifiers: Modifiers): number {
    const first = roll();
    return first === 1 && modifiers.rerollNaturalOnes ? roll() : first;
  }
  // Descending armour class: 10, less the body armour's ac, plus `ac` effects, less the defender's DEX modifier.
  static armorClass(defender: Combatant): number {
    const p = this.armorParts(defender);
    return 10 - p.armour - p.hide + p.effects - p.dexterity;
  }
  // What it is made of, one reckoning for the fight and every page that says it (OR-10211: ring mail read armour class
  // 5 on one sheet and 3 on another, the wearers' Dexterity and an elf's agility unsaid).
  static armorParts(defender: Combatant): { armour: number; hide: number; effects: number; dexterity: number } {
    // Worn armour, or an armour of force where that is better (never both: the SRD's armour bonus does not stack).
    // Without a force ward, keep a signed armour adjustment (feathers, or a large creature's size).
    const armour = Math.max(defender.armorAc, defender.modifiers.force ?? defender.armorAc);
    // Its hide beside it, or an enhancement of the hide where that is better (Barkskin's: never both).
    const hide = Math.max(defender.hide ?? 0, defender.modifiers.hide ?? 0);
    return { armour, hide, effects: defender.modifiers.ac ?? 0, dexterity: this.statMod(defender.dexterity) };
  }
  // Fighting.attack: a d20 at or above THAC0 − AC − to-hit hits; a natural 1 always misses; 20 less the critical range
  // increase is a critical; a defender with evasion then rolls d20 at or above 20 − evasion to cancel the hit.
  // What a blow is struck at, one number for the roll, its forecast and the page: a fixed stat block's to-hit, or the
  // modifier of the score it is struck with (Dexterity for a missile, else Strength), and what modifies it.
  static toHit(attacker: Combatant): number {
    const missile = attacker.weapon.missile === true;
    const fixed = attacker.weapon.attackBonus;
    return (fixed === undefined ? attacker.fixedToHit ?? this.statMod(missile ? attacker.dexterity : attacker.strength)
      : this.thac0(attacker.level) - 20 + fixed)
      + (attacker.modifiers.toHit ?? 0) + (attacker.weapon.enhancement ?? 0) - (attacker.weapon.secondary ? 5 : 0);
  }
  // What the die must reach. A block's to-hit is worked out against a person's armour class, 20 less the SRD's; a
  // beast's or monster's own is written 21 less it (FixedStatBlock), so a block's blow at a block needs one more.
  private static against(attacker: Combatant, defender: Combatant): number {
    const cover = defender.id && attacker.shieldedFromMe?.includes(defender.id);
    return this.armorClass(defender) - (cover ? 4 : 0);
  }
  private static need(attacker: Combatant, defender: Combatant): number {
    const block = attacker.weapon.attackBonus !== undefined || attacker.fixedToHit !== undefined;
    return this.thac0(attacker.level) - this.against(attacker, defender) - this.toHit(attacker)
      + (block && defender.fixedToHit !== undefined ? 1 : 0);
  }
  // A hit at one concealed is thrown for again (percent: d100), and misses at or under the concealment's chance.
  // The concealment's throw. One who fights blind (the SRD's Blind-Fight) and loses a blow in a melee to it throws once
  // more, and that throw stands.
  private static unseen(attacker: Combatant, hidden: number, percent: () => number): number {
    const thrown = percent();
    return thrown <= hidden && attacker.modifiers.rerollConcealment && !attacker.weapon.missile ? percent() : thrown;
  }
  static attack(attacker: Combatant, defender: Combatant, roll: () => number, percent?: () => number): AttackRoll {
    const toHit = this.toHit(attacker);
    const armorClass = this.against(attacker, defender);
    const need = this.need(attacker, defender);
    const natural = this.natural(roll, attacker.modifiers);
    const die = Math.max(1, natural + (attacker.modifiers.allRolls ?? 0));
    const success = this.passes(natural, die, need);
    if (!success) { return { die, need, toHit, armorClass, success: false, critical: false }; }
    const critical = natural >= 20 - (attacker.modifiers.criticalRangeIncrease ?? 0);
    const result: AttackRoll = { die, need, toHit, armorClass, success, critical };
    const hidden = this.concealment(attacker, defender);
    if (success && hidden > 0 && percent) {
      const thrown = this.unseen(attacker, hidden, percent);
      const visibleConcealment = attacker.modifiers.ignoreConcealment ? 0 : defender.modifiers.concealment ?? 0;
      const rangedWard = attacker.weapon.missile && (defender.modifiers.rangedConcealment ?? 0) > visibleConcealment;
      result.concealment = { die: thrown, chance: hidden, missed: thrown <= hidden,
        ...rangedWard ? { rangedWard: true } : {} };
      if (result.concealment.missed) { result.success = false; result.critical = false; return result; }
    }
    const evasion = defender.modifiers.evasion ?? 0;
    if (success && evasion) {
      const evade = this.d20(roll, defender.modifiers), needed = 20 - evasion;
      result.evasion = { die: evade, need: needed, evaded: evade >= needed };
      if (result.evasion.evaded) { result.success = false; result.critical = false; }
    }
    return result;
  }
  // The chance an attack lands, before the die is thrown: the same natural faces and rerolls,
  // and then not evaded. What the company sees on a blow it could strike.
  static chance(attacker: Combatant, defender: Combatant): number {
    const need = this.need(attacker, defender);
    const evasion = defender.modifiers.evasion ?? 0;
    let hits = 0, evades = 0;
    for (let r = 1; r <= 20; r++) {
      const die = Math.max(1, r + (attacker.modifiers.allRolls ?? 0));
      if (this.passes(r, die, need)) {
        hits += this.odds(r, attacker.modifiers);
      }
      if (evasion && Math.max(1, r + (defender.modifiers.allRolls ?? 0)) >= 20 - evasion) {
        evades += this.odds(r, defender.modifiers);
      }
    }
    const miss = Math.min(100, this.concealment(attacker, defender)) / 100;
    const hidden = attacker.modifiers.rerollConcealment && !attacker.weapon.missile ? miss * miss : miss;
    return (hits / 20) * (1 - hidden) * (1 - evades / 20);
  }
  static concealment(attacker: Combatant, defender: Combatant): number {
    if (attacker.weapon.missile && attacker.modifiers.noMissiles) { return 100; }
    return Math.max(attacker.modifiers.missChance ?? 0,
      attacker.modifiers.ignoreConcealment ? 0 : defender.modifiers.concealment ?? 0,
      attacker.weapon.missile ? defender.modifiers.rangedConcealment ?? 0 : 0);
  }
  // How often a natural face comes up, in twentieths: a 1 rerolled comes up once in twenty of its twentieths, and each
  // other face a twentieth more often.
  private static odds(face: number, m: Modifiers): number {
    return !m.rerollNaturalOnes ? 1 : face === 1 ? 1 / 20 : 21 / 20;
  }
  // The natural face after a permitted reroll decides automatic hits and saves, before any bonuses.
  static passes(natural: number, total: number, need: number): boolean {
    return natural === 20 || (natural !== 1 && total >= need);
  }
  static saveFailure(need: number, modifiers: Modifiers): number {
    let failures = 0;
    for (let face = 1; face <= 20; face++) {
      if (!this.passes(face, face + (modifiers.allRolls ?? 0), need)) { failures += this.odds(face, modifiers); }
    }
    return failures / 20;
  }
  // A touch (the SRD's melee and ranged touch attacks, srd-proving-cases.md case 35): the attack roll as a blow's, by
  // Strength for a touch and Dexterity for a ranged one, against the one touched as though it wore nothing: its armour,
  // its hide and an armour of force do not count, what it dodges by does (the SRD's touch armour class). A touch
  // spell's die makes no telling blow (Kyr's criticals are a weapon's weight).
  // Its throws by their sides: the d20, and a d100 for a concealment (see attack).
  static touch(attacker: Combatant, defender: Combatant, roll: (sides: number) => number, ranged: boolean): AttackRoll {
    const [hand, bare] = this.touching(attacker, defender, ranged);
    return { ...this.attack(hand, bare, () => roll(20), () => roll(100)), critical: false };
  }
  static touchChance(attacker: Combatant, defender: Combatant, ranged: boolean): number {
    const [hand, bare] = this.touching(attacker, defender, ranged);
    return this.chance(hand, bare);
  }
  private static touching(attacker: Combatant, defender: Combatant, ranged: boolean): [Combatant, Combatant] {
    return [{ ...attacker, weapon: { ...attacker.weapon, missile: ranged,
      attackBonus: undefined, secondary: undefined, damageBonus: undefined, enhancement: undefined } },
      { ...defender, armorAc: 0, hide: 0, modifiers: { ...defender.modifiers, force: 0, hide: 0 } }];
  }
  // Weapon damage after the die: a critical adds max(1, round(damage × 0.2 × max(1, ⌊level / 5⌋))), then the positive
  // STR (melee) or DEX (missile) modifier, then bonusMeleeDamage for melee weapons (Commands.handleAttack).
  // meleeBonus is the attacker's rolled bonusMeleeDamage, which only a melee weapon adds.
  static weaponDamage(attacker: Combatant, rolled: number, critical: boolean,
    meleeBonus = 0): { amount: number; critical: number } {
    const bonus = critical ? Math.max(1, Math.round(rolled * 0.2 * Math.max(1, Math.floor(attacker.level / 5)))) : 0;
    const missile = attacker.weapon.missile === true;
    const stat = attacker.weapon.damageBonus ?? (attacker.weapon.lesser ? 0
      : Math.max(0, this.statMod(missile ? attacker.dexterity : attacker.strength)));
    const melee = missile ? 0 : Math.max(0, meleeBonus);
    const amount = Math.max(0, rolled + bonus + stat + melee + (attacker.weapon.enhancement ?? 0)
      - (attacker.modifiers.weaponPenalty ?? 0));
    return { amount: attacker.weapon.damageBonus === undefined ? amount : Math.max(1, amount), critical: bonus };
  }
  // What a blow carries for a defense to be passed by: its weapon's tags, and a body's or a made thing's.
  static tags(weapon: WeaponProfile): string[] {
    return [...weapon.tags ?? [], ...weapon.missile ? ['missile'] : [], weapon.natural ? 'natural' : 'manufactured'];
  }
  // Commands.handleHit after the attack: the attacker's bonusDamage (not against itself), then the defender's
  // defenses in their order (see Defenses: immunity, resistance as a fraction, a flat resistance, the best reduction
  // the blow does not pass; true damage ignores them all). bonus is the attacker's rolled bonusDamage (zero when a
  // creature damages itself or there is no attacker).
  static mitigate(amount: number, type: string, options: {
    bonus: number; defender: Modifiers; physical: string[]; defenses?: readonly Defense[]; tags?: string[];
    least?: boolean; evaluate?: (amount: string) => number;
  }): Mitigated {
    return Defenses.mitigate({ amount, bonus: options.bonus, type, physical: options.physical,
      ...options.tags ? { tags: options.tags } : {}, ...options.least ? { least: true } : {},
      ...options.evaluate ? { evaluate: options.evaluate } : {} },
    options.defender, options.defenses);
  }
}
