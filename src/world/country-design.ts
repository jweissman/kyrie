import type { DeemValue } from 'deem';
import { Generation } from '../ports/generation';

// What a narrator may say of the country a generated world begins in before it is drawn: its land, the people who
// keep it and the faith they keep. Each is one of what the world's own tables draw for a country
// (data/generation/tables/places.json), given to the region's template as its own inputs, so that everything that
// follows from them (the god, the names, the towns, what is placed there) is drawn as for a country that came out so.
// Kept in the transcript's Drawn, so a replay and the country beyond draw it the same.
export interface CountryDesign { terrain?: string; people?: string; faith?: string }
type Choices = Record<keyof CountryDesign, string[]>;
type Table = { groups: Record<string, (string | { __value: string })[]> };

export class CountryDesigns {
  private static readonly tables: Record<keyof CountryDesign, string> =
    { terrain: 'regionTerrain', people: 'regionAncestry', faith: 'faithDomain' };
  private static readonly inputs: Record<keyof CountryDesign, string> =
    { terrain: 'terrain', people: 'ancestry', faith: 'domain' };
  private static known?: Choices;
  // Every value its table draws in any case: the land the world draws, the people it settles anywhere, its faiths.
  static choices(): Choices {
    return this.known ??= Object.fromEntries(Object.entries(this.tables).map(([key, name]) => {
      const table = Generation.tables[name] as Table;
      const drawn = Object.values(table.groups).flat().map(v => typeof v === 'string' ? v : v.__value);
      return [key, [...new Set(drawn)]];
    })) as Choices;
  }
  static refused(design: CountryDesign): string | undefined {
    const choices = this.choices();
    for (const [key, value] of Object.entries(design) as [keyof CountryDesign, string | undefined][]) {
      if (value === undefined) { continue; }
      if (!(key in choices)) { return `No country has a ${key}`; }
      if (!choices[key].includes(value)) { return `No country is drawn with ${key} ${value}: ${choices[key].join(', ')}`; }
    }
    return undefined;
  }
  // The region template's inputs for a design, and for the terrain a page chose alone (Drawn.terrain).
  static region(design: CountryDesign = {}, terrain?: string): Record<string, DeemValue> | undefined {
    const given = { ...terrain ? { terrain } : {}, ...design };
    const region = Object.fromEntries(Object.entries(given).flatMap(([key, value]) =>
      value === undefined ? [] : [[this.inputs[key as keyof CountryDesign], value]]));
    return Object.keys(region).length ? region : undefined;
  }
}
