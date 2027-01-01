import { join, resolve } from 'node:path';
import { HallCast } from '../../src/survival/hall-cast';

interface Held { damage: string }
interface Calling { hitDie: number; attributes: Record<string, number>; weapons: string[]; armor: string[];
  spellcasting?: { slots: number[][] } }
interface Beast { statistics: { hitDice: string; weapon: string; armor: string; attributes: { dexterity: number };
  strikes: { attackBonus: number; damageBonus: number }[] } }
// As the page reads them (web/arenas/arena-person.ts).
interface Told { hp: number; ac: number; hit: number; die: number; plus: number; holds?: string; says?: string }

// The figures that an arena is played by, read from the rules' own tables as the site is built: a rat's, a commoner's
// with a club, and those of each class that can be played there, at the first level and with all else as it is for
// anybody.
export class ArenaRules {
  private static readonly data = resolve(import.meta.dir, '../../data');
  private static async read(file: string): Promise<unknown> { return Bun.file(join(this.data, file)).json(); }
  // What is somewhere within a table by its name, whatever else the table has about it.
  private static found<T>(all: unknown, name: string): T {
    const tables = Object.values(all as Record<string, Record<string, T> | string>).filter(t => typeof t === 'object');
    const one = tables.find(t => name in t)?.[name];
    if (!one) { throw new Error(`The rules hold no ${name}`); }
    return one;
  }
  static async all(): Promise<Record<string, Told>> {
    const [classes, arms, armour, animals, natural] = await Promise.all(['catalog/classes.json',
      'catalog/items/arms.json',
      'catalog/items/armour.json', 'catalog/animals.json', 'catalog/items/natural.json'].map(async f => this.read(f)));
    const rat = this.beast(this.found(animals, 'rat'), natural, armour), out: Record<string, Told> = { rat };
    for (const [of, arm, holds] of [['commoner', 'club', 'cudgel'], ['mage', 'staff', 'staff'],
      ['warrior', 'longsword', 'sword']] as const) {
      const calling = this.found<Calling>(classes, of), { weapon } = this.found<{ weapon: Held }>(arms, arm);
      const worn = this.found<{ armor: { ac: number }; name: string }>(armour, calling.armor[0]!);
      out[of] = { ...this.calling(calling, weapon, worn.armor.ac, of === 'warrior' ? 1 : 0), holds,
        // As whoever goes down to the run has.
        ...of !== 'commoner' && { hp: HallCast.hp(1, of) },
        ...of !== 'commoner' && { says: this.says(calling, arm, worn.name) } };
    }
    return out;
  }
  private static beast({ statistics: { hitDice, weapon, armor, attributes, strikes: [bite] } }: Beast, natural: unknown,
    armour: unknown): Told {
    const held = this.found<{ weapon: Held }>(natural, weapon);
    const fur = this.found<{ armor: { ac: number } }>(armour, armor);
    // A part of one die, by its middle, and never under one.
    const [, many, sides, part] = /^(\d+)d(\d+)(?:\/(\d+))?$/.exec(hitDice) ?? [];
    const { die } = this.dice(held.weapon.damage);
    const hp = Math.max(1, Math.floor(Number(many) * (Number(sides) + 1) / 2 / Number(part ?? 1)));
    return { hp, ac: 10 + fur.armor.ac + Math.floor((attributes.dexterity - 10) / 2), hit: bite!.attackBonus, die,
      plus: bite!.damageBonus };
  }
  private static dice(told: string): { die: number; plus: number } {
    const [, die, plus] = /^1d(\d+)([+-]\d+)?$/.exec(told) ?? [];
    if (!die) { throw new Error(`No one die is rolled by ${told}`); }
    return { die: Number(die), plus: Number(plus ?? 0) };
  }
  // A score is ten and what the class adds to it; trained: what a level of it adds to a blow.
  private static calling({ hitDie, attributes: { strength = 0, constitution = 0, dexterity = 0 } }: Calling, held: Held,
    worn: number, trained: number): Told {
    const [strong, tough, quick] = [strength, constitution, dexterity].map(n => Math.floor(n / 2));
    const { die, plus } = this.dice(held.damage);
    return { hp: hitDie + tough!, ac: 10 + worn + quick!, hit: trained + strong!, die, plus: plus + strong! };
  }
  private static says({ spellcasting }: Calling, arm: string, worn: string): string {
    const first = spellcasting?.slots[0]?.[0] ?? 0;
    return first ? `A ${arm}, and ${first === 1 ? 'one spell' : `${first} spells`} of the first level`
      : `A ${arm}, and ${worn.toLowerCase()}`;
  }
}
