import text from '../../data/generation/wild/zones.kyrt' with { type: 'text' };
import folk from '../../data/generation/scenes/folk.json';
import { Draw } from './land/draw';
import { Terrain } from './land/terrain';
import { GeneralStores } from './general-stores';
import { KyrTemplates, type KyrSection, type KyrTemplate } from './kyr-template';
import { RegionGeography } from './region-geography';
import { RegionKey } from './region-key';
import { RegionTracts, type Standing } from './region-tracts';
import { StoryPeople } from './story-people';
import type { Region } from './region-writer';

// One thing the land has grown: its kind, the option of the kind drawn for it, the cell it stands on, and what it grew
// from. Its id is its parent's and its kind's, so it is the same whatever else its country grows.
export interface Element { id: string; kind: string; section: KyrSection; cell: number; parent?: Element;
  values: Record<string, string> }
type Sprung = Pick<Element, 'id' | 'kind' | 'cell'> & { parent: Element };

// What a generated country's land grows of itself (the owner, 28 December: "a lake gets a fishing-hut generated, which
// may spawn a fisherman, which may have adventure hooks/history of his own"): each of its lakes a typed element, by the
// cell it lies on, which grows what data/generation/wild/zones.kyrt says its kind may, element by element; and each
// element that has a story (storied) is dealt one of its kind's, a staging of a situation of the library with its roles
// bound to that element and what it grew from. Every draw is keyed by the element's own id (OR-10361):
// a kind, an option, a lake or a story added moves no other element, and only those dealt the new story their story.
export class RegionElements {
  static readonly template = KyrTemplates.parse(text);
  // The most stories a country's elements have at once: each is a module installed at the start (17 to 25 ms, 43 KB).
  static readonly most = 12;
  // Every element of a country, each after what it grew from. A lake with no shore to stand on grows nothing.
  static of(region: Region, by = this.template): Element[] {
    const walked = this.walked(region);
    return RegionGeography.atlas(region).lakes.flatMap(lake => {
      const id = `lk${[...lake.cells].sort((a, b) => a - b)[0]!}`, cell = this.shore(region, { id, lake: lake.cells, walked });
      return cell === undefined ? []
        : this.grow(region, { id, kind: 'lake', cell, parent: this.water(region, lake, cell) }, by);
    });
  }
  // An element and all it grows, depth first.
  private static grow(region: Region, at: Sprung, by: KyrTemplate): Element[] {
    const element = this.drawn(region, at, by);
    if (!element) { return []; }
    return [element, ...this.said(element, 'spawns').map(s => s.split(' ')).flatMap(([kind, odds]) => {
      const id = `${at.id}_${kind}`;
      return Draw.index(`${RegionKey.of(region)}:${id}:grows`, 100) < Number(odds)
        ? this.grow(region, { id, kind: kind!, cell: at.cell, parent: element }, by) : [];
    })];
  }
  // The water a lake is, which says its name and where its shore is walked.
  private static water(region: Region, lake: { naming: { name: string } }, cell: number): Element {
    const [x, y] = RegionGeography.spot(region, cell);
    return { id: '', kind: 'water', section: { group: 'water', option: 'water', weight: 1, lines: [], said: [] }, cell,
      values: { water: lake.naming.name, x: `${x}`, y: `${y}`, within: this.within(region, cell) } };
  }
  // The cells that can be walked to from the country's towns (an islet between two lakes cannot).
  private static walked(region: Region): Set<number> {
    const land = RegionGeography.atlas(region).land, dry = new Set(RegionTracts.cells(region));
    const seen = new Set(region.settlements.flatMap(s => s.cell === undefined ? [] : [s.cell]));
    for (const c of seen) {
      for (const n of RegionTracts.neighbours(c, land.width, land.height)) { if (dry.has(n)) { seen.add(n); } }
    }
    return seen;
  }
  // The one stretch of a lake's shore its elements stand on: of those that can be walked to, one with nothing built on
  // it and no road over it where there is one, each ranked by its own cell.
  private static shore(region: Region, at: { id: string; lake: number[]; walked: Set<number> }): number | undefined {
    const { id, lake, walked } = at;
    const land = RegionGeography.atlas(region).land, key = RegionKey.of(region);
    const built = new Set(RegionTracts.built(region).map(s => s.cell));
    const roads = new Set(RegionGeography.roads(region).flatMap(r => r.route.cells));
    const free = [...new Set(lake.flatMap(c => RegionTracts.neighbours(c, land.width, land.height)))]
      .filter(c => walked.has(c) && !built.has(c));
    const quiet = free.filter(c => !roads.has(c));
    return this.ranked(`${key}:${id}:shore`, quiet.length ? quiet : free)[0];
  }
  // Candidates in the order of a draw of each one's own, by the key and what each is called.
  private static ranked<T>(key: string, list: readonly T[], id: (x: T) => string = String,
    weight?: (x: T) => number): T[] {
    return list.map(x => [x, Draw.race(`${key}:${id(x)}`, weight?.(x))] as const).sort((a, b) => a[1] - b[1])
      .map(([x]) => x);
  }
  // The wild country a cell is in, or the open country.
  private static within(region: Region, cell: number): string {
    return RegionGeography.atlas(region).zones.find(z => z.parts.some(p => p.includes(cell)))?.id ?? RegionTracts.open;
  }
  // An element of a kind, its option drawn by weight, each option by its own key.
  private static drawn(region: Region, at: Sprung, by: KyrTemplate): Element | undefined {
    const kinds = by.sections.filter(s => s.group === at.kind);
    const section = this.ranked(`${RegionKey.of(region)}:${at.id}:is`, kinds, s => s.option, s => s.weight)[0];
    return section && { ...at, section, values: { ...at.parent.values, [at.kind]: at.id, e: at.id } };
  }
  // The story each of a country's elements has, by the element's id: whether it has one by its own draw, at most as
  // many as may be (most), and which by a deal, so that no two in a country have the same while there is another.
  static stories(region: Region, elements = this.of(region), by = this.template): Map<string, KyrSection> {
    const key = `${RegionKey.of(region)}:picayune`, out = new Map<string, KyrSection>();
    const storied = this.ranked(`${key}:kept`, elements.filter(e => Draw.index(`${key}:${e.id}:storied`, 100)
      < Number(this.said(e, 'storied')[0] ?? 0)), e => e.id).slice(0, this.most);
    for (const kind of new Set(storied.map(e => e.kind))) {
      const rows = by.sections.filter(s => s.group === `${kind}_story`);
      const holders = storied.filter(e => e.kind === kind).map(e => e.id);
      for (const [id, option] of Draw.deal(`${key}:${kind}`, rows.map(r => r.option), holders)) { out.set(id, rows.find(r => r.option === option)!); }
    }
    return out;
  }
  // Where the elements stand, for the stretch of country each is in: a lake's shore gone into by one way, seen from
  // afar as the first thing on it that can be.
  static standing(region: Region): Standing[] {
    const all = this.of(region);
    return all.filter(e => e.kind === 'lakeside').map(shore => {
      const seen = all.filter(e => e.cell === shore.cell).flatMap(e => this.said(e, 'afar').map(afar => ({ id: e.id, afar })))[0];
      return { id: shore.id, room: shore.id, cell: shore.cell, ...seen };
    });
  }
  // The places among them, each with its cell and what the map shows it as.
  static places(region: Region): { id: string; cell: number; sign?: string }[] {
    return this.of(region).flatMap(e => this.said(e, 'sign').map(sign => ({ id: e.id, cell: e.cell, sign })));
  }
  private static said(e: Element, what: string): string[] {
    return e.section.said.filter(s => s.startsWith(`${what} `)).map(s => s.slice(what.length + 1));
  }
  static lines(region: Region): string[] {
    const elements = this.of(region), stories = this.stories(region, elements), people = this.people(region, elements);
    return elements.flatMap(e => {
      const values = { ...e.values, ...people.get(e.id) };
      return KyrTemplates.declared([...e.section.lines, ...stories.get(e.id)?.lines ?? []], values, `elements ${e.kind}`);
    });
  }
  // Who each person among them is: he or she, of the people of the nearest town, by a name nobody else of the country
  // has; each ranks the names by its own id, so that only two who would have the same name move each other.
  static people(region: Region, elements = this.of(region)): Map<string, Record<string, string>> {
    const out = new Map<string, Record<string, string>>(), persons = elements.filter(e => e.section.lines
      .some(l => /^\s*Person \{e\} /.test(l)));
    if (!persons.length) { return out; }
    const own = StoryPeople.country(region), key = RegionKey.of(region), land = RegionGeography.atlas(region).land;
    const taken = new Set([...own, ...GeneralStores.keepers(region, new Set(own)).map(k => k.name)]
      .flatMap(n => [n, n.split(' ')[0]!]));
    const given = folk.given as unknown as Record<string, Record<string, string[]>>;
    const families = folk.family as unknown as Record<string, string[]>;
    for (const e of persons) {
      const town = region.settlements.filter(s => s.cell !== undefined)
        .sort((a, b) => Terrain.distance(land, a.cell!, e.cell) - Terrain.distance(land, b.cell!, e.cell))[0];
      const people = town?.folk ?? region.ancestry, she = Draw.index(`${key}:${e.id}:pronoun`, 2) === 0;
      const names = this.ranked(`${key}:${e.id}:name`, (given[people] ?? given.human!)[she ? 'she' : 'he']!);
      // Where every given name of a people is borne already, one with a family's name to it.
      const whole = this.ranked(`${key}:${e.id}:family`, families[people] ?? families.human!).map(f => `${names[0]!} ${f}`);
      const name = [...names, ...whole].find(n => !taken.has(n)) ?? whole[0]!;
      taken.add(name);
      out.set(e.id, { name, folk: people, he: she ? 'she' : 'he', his: she ? 'her' : 'his' });
    }
    return out;
  }
}
