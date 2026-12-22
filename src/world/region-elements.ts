import text from '../../data/generation/wild/zones.kyrt' with { type: 'text' };
import folk from '../../data/generation/scenes/folk.json';
import { Draw } from './land/draw';
import { Terrain } from './land/terrain';
import { GeneralStores } from './general-stores';
import type { ElementOption, ElementStory, Values } from './element-declarations';
import { ElementLowering } from './element-lowering';
import { ElementTemplate } from './element-template';
import { RegionGeography } from './region-geography';
import { RegionKey } from './region-key';
import { RegionTracts, type Standing } from './region-tracts';
import { StoryPeople } from './story-people';
import type { Region } from './region-writer';

// One thing the land has grown: its kind, the option of the kind drawn for it, the cell it stands on, and what the
// template's holes are for it. Its id is its parent's and its kind's: the same whatever else its country grows.
export interface Element { id: string; kind: string; option: ElementOption; cell: number; values: Values }
type Sprung = Omit<Element, 'option'>;
// Who a person among them is.
export interface ElementPerson { name: string; folk: string; he: string }

// What a generated country's land grows of itself (the owner, 28 December: "a lake gets a fishing-hut generated, which
// may spawn a fisherman, which may have adventure hooks/history of his own"): each of its lakes a typed element, by the
// cell it lies on, which grows what data/generation/wild/zones.kyrt says its kind may, element by element; and each
// element that has a story (storied) is dealt one of its kind's, a staging of a situation of the library with its roles
// bound to that element and what it grew from. The template is read once, its kinds, odds, stories and Kyr typed and
// checked (ElementTemplate), and each element's declarations are filled as data and lowered (ElementLowering), never
// Kyr read again. Every draw is
// keyed by the element's own id (OR-10361): a kind, an option, a lake or a story added moves no other element, and only
// those dealt the new story their story.
export class RegionElements {
  private static made?: ElementTemplate;
  static get template(): ElementTemplate { return this.made ??= this.read(text); }
  // The template's text read, or another's in its place (a kind, an option or a story added).
  static read(written: string): ElementTemplate {
    return ElementTemplate.read(written, { file: 'data/generation/wild/zones.kyrt', root: 'lake',
      holes: { water: 'text', x: 'number', y: 'number', within: 'id' },
      person: { name: 'text', folk: 'word', he: 'word' } });
  }
  // The most stories a country's elements have at once: each is a module installed at the start (17 to 25 ms, 43 KB).
  static readonly most = 12;
  // Every element of a country, each after what it grew from. A lake with no shore to stand on grows nothing.
  static of(region: Region, by = this.template): Element[] {
    const walked = this.walked(region);
    return RegionGeography.atlas(region).lakes.flatMap(lake => {
      const id = `lk${[...lake.cells].sort((a, b) => a - b)[0]!}`, cell = this.shore(region, { id, lake: lake.cells, walked });
      return cell === undefined ? []
        : this.grow(region, { id, kind: 'lake', cell, values: this.water(region, lake, cell) }, by);
    });
  }
  // An element and all it grows, depth first.
  private static grow(region: Region, at: Sprung, by: ElementTemplate): Element[] {
    const element = this.drawn(region, at, by);
    if (!element) { return []; }
    return [element, ...element.option.spawns.flatMap(({ kind, odds }) => {
      const id = `${at.id}_${kind}`;
      return Draw.index(`${RegionKey.of(region)}:${id}:grows`, 100) < odds
        ? this.grow(region, { id, kind, cell: at.cell, values: element.values }, by) : [];
    })];
  }
  // What a lake's water gives all that grows by it: its name, and where its shore is walked.
  private static water(region: Region, lake: { naming: { name: string } }, cell: number): Values {
    const [x, y] = RegionGeography.spot(region, cell);
    return { water: lake.naming.name, x, y, within: this.within(region, cell) };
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
  private static drawn(region: Region, at: Sprung, by: ElementTemplate): Element | undefined {
    const option = this.ranked(`${RegionKey.of(region)}:${at.id}:is`, by.of(at.kind), o => o.name, o => o.weight)[0];
    return option && { ...at, option, values: { ...at.values, [at.kind]: at.id, e: at.id } };
  }
  // The story each of a country's elements has, by the element's id: whether it has one by its own draw, at most as
  // many as may be (most), and which by a deal, so that no two in a country have the same while there is another.
  static stories(region: Region, elements = this.of(region), by = this.template): Map<string, ElementStory> {
    const key = `${RegionKey.of(region)}:picayune`, out = new Map<string, ElementStory>();
    const storied = this.ranked(`${key}:kept`, elements.filter(e => Draw.index(`${key}:${e.id}:storied`, 100)
      < e.option.storied), e => e.id).slice(0, this.most);
    for (const kind of new Set(storied.map(e => e.kind))) {
      const rows = by.stories(kind);
      const holders = storied.filter(e => e.kind === kind).map(e => e.id);
      for (const [id, option] of Draw.deal(`${key}:${kind}`, rows.map(r => r.name), holders)) { out.set(id, rows.find(r => r.name === option)!); }
    }
    return out;
  }
  // Where the elements stand, for the stretch of country each is in: a lake's shore gone into by one way, seen from
  // afar as the first thing on it that can be.
  static standing(region: Region): Standing[] {
    const all = this.of(region);
    return all.filter(e => e.kind === 'lakeside').map(shore => {
      const [seen] = all.flatMap(({ id, cell, option: { afar } }) => cell === shore.cell && afar ? [{ id, afar }] : []);
      return { id: shore.id, room: shore.id, cell: shore.cell, ...seen };
    });
  }
  // The places among them, each with its cell and what the map shows it as.
  static places(region: Region): { id: string; cell: number; sign?: string }[] {
    return this.of(region).flatMap(e => e.option.sign ? [{ id: e.id, cell: e.cell, sign: e.option.sign }] : []);
  }
  static lines(region: Region): string[] {
    const elements = this.of(region), stories = this.stories(region, elements), people = this.people(region, elements);
    return elements.flatMap(e => {
      const values = { ...e.values, ...people.get(e.id) };
      const declares = [...e.option.declares, ...stories.get(e.id)?.declares ?? []];
      return declares.flatMap(d => ElementLowering.line(e.kind, d, values));
    });
  }
  // Who each person among them is: he or she, of the people of the nearest town, by a name nobody else of the country
  // has; each ranks the names by its own id, so that only two who would have the same name move each other.
  static people(region: Region, elements = this.of(region)): Map<string, ElementPerson> {
    const out = new Map<string, ElementPerson>(), persons = elements.filter(e => e.option.is === 'person');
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
      out.set(e.id, { name, folk: people, he: she ? 'she' : 'he' });
    }
    return out;
  }
}
