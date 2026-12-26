import type { DeemValue } from 'deem';
import { Generation } from '../ports/generation';

// What a narrator may say of the country a generated world begins in before it is drawn: its land, the people who
// keep it and the faith they keep. Each is one of what the world's own tables draw for a country
// (data/generation/tables/places.json), given to the region's template as its own inputs, so that everything that
// follows from them (the god, the names, the towns, what is placed there) is drawn as for a country that came out so.
// Kept in the transcript's Drawn, so a replay and the country beyond draw it the same. adventures: the scenarios a
// narrator chose for it, by id, placed ahead of the draw where they fit (WorldAssembler.settle; OR-12019).
export interface CountryDesign { terrain?: string; people?: string; faith?: string; adventures?: string[] }
type Drawn = 'terrain' | 'people' | 'faith';
type Choices = Record<Drawn, string[]>;
type Table = { groups: Record<string, (string | { __value: string })[]> };

export class CountryDesigns {
  private static readonly tables: Record<Drawn, string> =
    { terrain: 'regionTerrain', people: 'regionAncestry', faith: 'faithDomain' };
  private static readonly inputs: Record<Drawn, string> =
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
    const { adventures, ...drawn } = design;
    if (adventures && (adventures.length > 4 || adventures.some(a => !/^[a-z][a-z0-9-]*$/.test(a)))) {
      return 'Name at most four adventures, by id';
    }
    for (const [key, value] of Object.entries(drawn) as [Drawn, string | undefined][]) {
      if (value === undefined) { continue; }
      if (!(key in choices)) { return `No country has a ${key}`; }
      if (!choices[key].includes(value)) { return `No country is drawn with ${key} ${value}: ${choices[key].join(', ')}`; }
    }
    return undefined;
  }
  // The region template's inputs for a design, and for the terrain a page chose alone (Drawn.terrain).
  static region(design: CountryDesign = {}, terrain?: string): Record<string, DeemValue> | undefined {
    const drawn = { terrain: design.terrain ?? terrain, people: design.people, faith: design.faith };
    const region = Object.fromEntries(Object.entries(drawn).flatMap(([key, value]) =>
      value === undefined ? [] : [[this.inputs[key as Drawn], value]]));
    return Object.keys(region).length ? region : undefined;
  }
  // What the country is drawn by (WorldDrawings' ask): its region's inputs, and the adventures chosen for it.
  static ask(design: CountryDesign = {}, terrain?: string): { region?: Record<string, DeemValue>; chosen?: string[] } {
    const region = this.region(design, terrain);
    return { ...region ? { region } : {}, ...design.adventures?.length ? { chosen: design.adventures } : {} };
  }
  // Each chosen adventure the drawing has not placed, and why: one not in the library, or not fit for this country.
  static unplaced(design: CountryDesign, drawing: { library: { manifest: { id: string } }[];
    standing: { manifest: { id: string } }[]; eligibility: { fits: boolean; why?: string }[];
    placements: { scenario: string }[] }): string | undefined {
    const why = (design.adventures ?? []).flatMap(id => {
      if (drawing.placements.some(p => p.scenario === id)) { return []; }
      const i = drawing.library.findIndex(e => e.manifest.id === id);
      const known = i >= 0 || drawing.standing.some(e => e.manifest.id === id);
      return [`${id} ${known ? drawing.eligibility[i]?.why ?? 'has no room left here' : 'is no adventure of the library'}`];
    });
    return why.length ? why.join('; ') : undefined;
  }
}
