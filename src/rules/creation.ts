import { CharacterFacts } from './character-facts';
import { Identities } from './identities';
import { Repertoire } from './repertoire';
import { Callings } from '../ports/callings';
import { Abilities } from '../ports/abilities';
import type { Attribute, CharacterClass, Proficiencies } from './catalog-schema';
import { Fighting } from './fighting';
import { Amounts } from './amounts';
import { Loadouts } from './loadouts';
import type { ItemCatalog } from '../item-catalog';

export interface Chassis {
  hitDie: number; attributes: Partial<Record<Attribute, number>>; abilities: string[]; traits: string[];
  weapons: string[]; armor: string[]; fixed?: Record<Attribute, number>; hitPoints?: number;
  growth?: { hitPoints?: { base: number; perLevel: number } };
  // A fixed stat block's Hit Dice (see Statistics.hitDice): its hit points, whatever level it is met at.
  hitDice?: string; listedHp?: number;
}
// Who would use a thing: their calling, and the perks they hold.
export interface Trained { classId?: string | undefined; traits?: readonly string[] | undefined }
// Orsino's character creation (CharacterRecord and the pc template) and its NPC hit points, as rules over the canon.
export class Creation {
  static readonly picks: Record<number, number> = { 1: 3, 2: 2, 3: 1 };
  static a(word: string): string { return `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`; }
  static classOf(id: string | undefined): CharacterClass | undefined {
    return id ? Callings.of(Identities.given.resolve('classes', id)) : undefined;
  }
  static classId(id: string): string { return Identities.given.resolve('classes', id); }
  // What a calling brings at the levels after `from` up to `to`: the techniques it learns and the traits it takes.
  static features(classId: string | undefined, from: number, to: number): { abilities: string[]; traits: string[] } {
    const due = (this.classOf(classId)?.features ?? []).filter(f => f.level > from && f.level <= to);
    return { abilities: due.flatMap(f => f.abilities ?? []), traits: due.flatMap(f => f.traits ?? []) };
  }
  // A person's chassis comes from its ancestry, its class and the class's features to its level; a species
  // creature's from its own statistics.
  static chassis(catalog: ItemCatalog, raceId: string, classId?: string, level = 1): Chassis {
    if (catalog.isBody(raceId)) {
      const s = catalog.creature(raceId), st = s.statistics!;
      // A kind with Hit Dice is a fixed stat block: met at any level, its qualities and hit points are its own.
      const grow = st.growth && !st.hitDice ? Math.round(level / 8) : 0;
      const size = s.outfit && catalog.ancestry(s.outfit.ancestry)?.size;
      return { hitDie: st.hitDie ?? 0, attributes: {}, abilities: s.abilities ?? [],
        traits: size ? [...s.traits ?? [], size] : s.traits ?? [],
        weapons: [st.weapon], armor: st.armor ? [st.armor] : [],
        ...typeof st.attributes === 'object' ? { fixed: Object.fromEntries(Object.entries(st.attributes)
          .map(([k, v]) => [k, v + grow])) as Record<Attribute, number> } : {},
        ...st.hitPoints ? { hitPoints: st.hitPoints } : {}, ...st.growth ? { growth: st.growth } : {},
        ...st.hitDice ? { hitDice: st.hitDice, ...st.listedHp ? { listedHp: st.listedHp } : {} } : {} };
    }
    const a = catalog.ancestry(raceId) ?? CharacterFacts.given.ancestries()[raceId], c = this.classOf(classId);
    if (!a || !c) { throw new Error(`A person needs an ancestry and a class: ${raceId}/${classId ?? '-'}`); }
    const attributes: Partial<Record<Attribute, number>> = { ...a.attributes };
    for (const [k, v] of Object.entries(c.attributes)) {
      attributes[k as Attribute] = (attributes[k as Attribute] ?? 0) + v;
    }
    const features = this.features(classId, 0, level);
    // And what its people are born able to do (a lizardfolk's Blade and bite: Ancestry.techniques).
    return { hitDie: c.hitDie, attributes, abilities: [...c.abilities, ...features.abilities, ...a.techniques ?? []],
      // A wielder fights with weapons of its own size (an ogre a great club: see Sizes).
      traits: [...a.traits, ...features.traits], weapons: c.weapons.map(w => CharacterFacts.given.wielded(raceId, w)),
      armor: c.armor };
  }
  // A first-level character has its hit die and its Constitution's modifier, a penalty too, and never less than one
  // (the SRD's: OR-10654; Orsino's pc template took no penalty). A person made above the first level has Orsino's NPC
  // formula: max(2, round(hitDie + (level − 1) × hitDie / 2 + statMod(con))).
  // A creature's hit points: its Hit Dice's listed average (or the throw given for them), fixed, grown by Orsino's
  // monster template, or rolled from its hit die. Hit Dice come first, so no growth can reach a fixed stat block.
  static health(chassis: Chassis, level: number, constitution: number,
    at: { thrown?: number; company?: number } = {}): number {
    // Its Hit Dice may read its level and the company it meets (#level, #company: see StatExpressions).
    if (chassis.hitDice) {
      return Math.max(1, at.thrown ?? chassis.listedHp
        ?? Amounts.listed(chassis.hitDice, { level, company: at.company ?? 1 }));
    }
    return chassis.hitPoints ?? (chassis.growth?.hitPoints ? this.grown(chassis.growth.hitPoints, level, constitution)
      : this.hitPoints(chassis.hitDie, level, constitution));
  }
  // Orsino's monster template: max(1, the line's hit points + its own modifier, which rounds half up, + perLevel ×
  // level). The SRD has no such template, so its kinds keep the hit points they were written with (OR-1396).
  static grown(growth: { base: number; perLevel: number }, level: number, constitution: number): number {
    return Math.max(1, growth.base + Math.round((constitution - 10) / 2) + growth.perLevel * level);
  }
  static hitPoints(hitDie: number, level: number, constitution: number): number {
    const mod = Fighting.statMod(constitution);
    return level <= 1 ? Math.max(1, hitDie + mod) : Math.max(2, Math.round(hitDie + ((level - 1) * hitDie) / 2 + mod));
  }
  // What can be learned, prepared or granted: a playable ability (see CanonRuntime.playable).
  static executable(id: string): boolean { return !!Abilities.of(id) && Repertoire.given.playable(id); }
  // The spells of a tradition at one level that Kyr can execute, optionally within a school or domain. Never a secret
  // one (a family's own, had by a grant: Whim).
  // Read of the whole catalog once a book: every caster made had read it a dozen times over. What is secret is asked at
  // each reading.
  static spellbook(tradition: string, level: number, restriction?: string, native = false): string[] {
    const key = `${tradition} ${level} ${restriction ?? ''} ${native}`;
    return Abilities.book(key, () => this.listed(tradition, level, restriction, native))
      .filter(id => !Abilities.of(id)?.spell?.secret);
  }
  private static listed(tradition: string, level: number, restriction: string | undefined, native: boolean): string[] {
    const additional = native ? [] : Abilities.study(restriction, level);
    return Abilities.all().filter(([id, a]) => a.spell?.tradition === tradition
      && a.spell.level === level
      && this.executable(id) && (!restriction || (!native && a.spell.school === 'universal')
        || a.spell.school === restriction || a.spell.domain === restriction
        || additional.includes(id)))
      .map(([id]) => id).sort();
  }
  static proficient(p: Proficiencies, item: { kind?: string; weight?: string; type?: string }, field: 'kind' | 'type'): boolean {
    if (p.all) { return true; }
    if (p.kinds && !p.kinds.includes(item[field] ?? '')) { return false; }
    return !(p.weights && !p.weights.includes(item.weight ?? ''));
  }
  // Inventory.isProficient for weapons and armour. A creature without a class (a species) is proficient by nature.
  // And whoever begins with a thing knows its use: what the calling itself starts with, enchanted or plain (a cleric's
  // splint mail, once taken off, could not be put on again), and what the life's loadout carries (Loadouts). Of
  // nineteen loadouts a cleric could use two whole, and one dealt a harness and a sword of flames went into her first
  // fight in neither, told nothing of why (the careful reader's cold run of 25 December; OR-11500).
  static canEquip(catalog: ItemCatalog, who: Trained, itemKind: string): boolean {
    const c = this.classOf(who.classId), item = catalog.find(itemKind);
    if (!c || !item || [...c.weapons, ...c.armor].includes(itemKind.split('/')[0]!)
      || who.traits?.some(perk => Loadouts.of(perk).includes(itemKind))) { return true; }
    if (item.weapon && item.slot === 'weapon') { return this.proficient(c.proficiencies.weapons, item.weapon, 'kind'); }
    if (item.armor) { return this.proficient(c.proficiencies.armor, item.armor, 'type'); }
    return true;
  }
}
