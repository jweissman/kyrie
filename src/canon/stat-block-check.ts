import type { Species } from '../rules/catalog-schema';
import type { Canon } from './canon';
import type { Defense } from '../rules/defenses';
import type { InnateSpells } from '../rules/daily-uses';
// A record's fixed stat block as the canon's validation reads it (FixedStatBlock is how play reads it).
export class StatBlockCheck {
  static outfit(body: Species, catalog: Pick<typeof Canon, 'ancestries' | 'item'>): string[] {
    const kit = body.outfit;
    if (!kit) { return []; }
    const issues: string[] = [], weapon = typeof kit.weapon === 'string' ? catalog.item(kit.weapon) : undefined;
    const armor = typeof kit.armor === 'string' && catalog.item(kit.armor);
    if (!Object.hasOwn(catalog.ancestries, kit.ancestry) || !body.statistics?.hitDice) {
      issues.push('an outfit needs a people and fixed Hit Dice');
    }
    if (!weapon?.weapon || weapon.weapon.natural || weapon.slot !== 'weapon') { issues.push('needs a wielded weapon'); }
    if (kit.armor !== undefined && (!armor || !armor.armor || armor.slot !== 'body')) { issues.push('needs wearable armour'); }
    if (!Number.isSafeInteger(kit.attackBonus) || !Number.isSafeInteger(kit.damageBonus)
      || (kit.damage !== undefined && !/^[1-9]\d*d[1-9]\d*$/.test(kit.damage))) {
      issues.push('an outfit needs whole bonuses and valid damage dice');
    }
    return issues;
  }
  static validDefenseAmount(d: Defense): boolean {
    if (d.kind === 'fastHealing') { return Number.isSafeInteger(d.amount) && d.amount > 0; }
    return d.kind !== 'spellResistance' || Number.isSafeInteger(d.amount);
  }
  static powers(powers: InnateSpells | undefined, spells: Record<string, { spell?: object }>): string[] {
    return Object.entries(powers ?? {}).flatMap(([id, power]) => {
      if (!spells[id]?.spell) { return [`unknown innate spell ${id}`]; }
      if (!power || Object.keys(power).some(k => !['castingLevel', 'uses'].includes(k))
        || [power.castingLevel, power.uses].some(n => !Number.isSafeInteger(n) || n < 1)) {
        return [`${id} needs a positive whole caster level and daily allowance`];
      }
      return [];
    });
  }
  static readonly attributes = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
  // What is wrong with a record's fixed stat block, said as the validation says it: the three saves and a bonus, whole
  // numbers, and only where the record's Hit Dice make it fixed (an ordinary creature keeps the saves and blows its
  // level gives it); and its own six scores (srd-proving-cases.md case 65), each a whole number of one or more, beside
  // Hit Dice and with no attributes of its own to add to them.
  static refused(st: { saves?: object; attackBonus?: number; hitDice?: string; listedHp?: number; scores?: object;
    attributes?: object | string; attacks?: string[];
    strikes?: { attackBonus: number; damageBonus: number; damage?: string; rend?: string }[] }): string[] {
    const out: string[] = [], saves = Object.entries(st.saves ?? {}), scores = Object.entries(st.scores ?? {});
    if (st.listedHp !== undefined && (!st.hitDice || !Number.isSafeInteger(st.listedHp) || st.listedHp < 1)) {
      out.push('listed hit points require Hit Dice and a positive whole number');
    }
    if (st.saves && (saves.length !== 3 || saves.some(([k, n]) => !['fortitude', 'reflex', 'will'].includes(k)
      || !Number.isInteger(n)))) { out.push('saves are Fortitude, Reflex and Will, each a whole number'); }
    if (st.attackBonus !== undefined && !Number.isInteger(st.attackBonus)) { out.push('attack bonus not whole'); }
    if ((st.saves || st.attackBonus !== undefined) && !st.hitDice) {
      out.push('saves and an attack bonus are a fixed stat block\'s, and want its Hit Dice beside them');
    }
    if (st.strikes && (!st.hitDice || !Array.isArray(st.attacks) || !st.attacks.length
      || !Array.isArray(st.strikes) || st.strikes.length !== st.attacks.length
      || st.strikes.some(s => !s || !Number.isSafeInteger(s.attackBonus) || !Number.isSafeInteger(s.damageBonus)
        || (s.damage !== undefined && !/^[1-9]\d*d[1-9]\d*$/.test(s.damage))
        || (s.rend !== undefined && !/^[1-9]\d*d[1-9]\d*(?:[+-]\d+)?$/.test(s.rend))
        || Object.keys(s).some(k => !['attackBonus', 'damageBonus', 'damage', 'rend'].includes(k))))) {
      out.push('strikes want Hit Dice and one pair of whole bonuses for each natural attack');
    }
    if (st.scores && (scores.length !== 6 || st.attributes || !st.hitDice
      || scores.some(([k, n]) => !this.attributes.includes(k) || !Number.isInteger(n) || (n as number) < 1))) {
      out.push('scores are the six, each a whole number of one or more, beside Hit Dice and no attributes');
    }
    return out;
  }
}
