import list from '../../data/catalog/spell-families.json';
import type { Familiar } from '../looks/spell-families';

// Which family each spell is of, out of the list that is made of the books' entries (scripts/spell-families.ts).
export class Families {
  private static readonly all = list.ruled as unknown as Readonly<Record<string, Familiar>>;
  static of(ability: string): Familiar | undefined { return this.all[ability]; }
  static get spells(): readonly string[] { return Object.keys(this.all); }
}
