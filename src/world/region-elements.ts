import text from '../../data/generation/wild/chains.kyrt' with { type: 'text' };
import picayunes from '../../data/generation/wild/picayunes.json';
import folk from '../../data/generation/scenes/folk.json';
import { Draw } from './land/draw';
import { Terrain } from './land/terrain';
import { GeneralStores } from './general-stores';
import { ElementDeclarations, type ElementOption, type ElementStory, type Holes, type Root, type Stages, type Values }
  from './element-declarations';
import { ElementLowering } from './element-lowering';
import { ElementTemplate } from './element-template';
import { ReferenceSettlement } from './reference-settlement';
import { KyrTemplates } from './kyr-template';
import { RegionGeography } from './region-geography';
import { RegionKey } from './region-key';
import { RegionTracts, type Standing } from './region-tracts';
import { Zones } from './land/zones';
import { StoryPeople } from './story-people';
import { TownReturn } from './town-return';
import type { Region, Settlement } from './region-writer';

// One thing the land has grown: its kind, the option of the kind drawn for it, the cell it stands on, and what the
// template's holes are for it. Its id is its parent's and its kind's: the same whatever else its country grows.
// root: the kind its chain grows from; door: the place it is at or within that the open country leads into, its chain's
// first, if there is one yet.
// home: of a chain in the reference game's own hex, its town, what the ground is called, and the story at its end.
export interface Element { id: string; kind: string; option: ElementOption; cell: number; values: Values;
  root: string; door?: string; home?: Home }
// (past: the places gone through to its story past the first, by which the nearest trouble is told of first: wayOff.)
interface Home { town: Settlement; name: string; story?: ElementStory; past?: number }
// A named thing of the land a root may stand on: its cells, and those an element of it could be at.
interface Ground { cells: readonly number[]; stand: readonly number[]; name: string }
type Sprung = Omit<Element, 'option'>;
// Who a person among them is.
export interface ElementPerson { name: string; folk: string; he: string }

// What a generated country's land grows of itself (the owner, 28 December: "a lake gets a fishing-hut generated, which
// may spawn a fisherman, which may have adventure hooks/history of his own"): chains of typed elements, each from a
// root that stands on a ground of the country's (a lake, a river, a stretch of wild country), as
// data/generation/wild/chains.kyrt says; and each element that has a story (storied) is dealt one of its kind's, a
// staging of a situation of the library with its roles bound to that element and what it grew from. The file is read
// once, its kinds, odds, stories and Kyr typed and checked (ElementTemplate), and each element's declarations are
// filled as data and lowered (ElementLowering), never Kyr read again. No chain is known here by name: another is added
// in the file. Every draw is keyed by the element's own id (OR-10361): a chain, a kind, an option, a lake or a story
// added moves no other element, and only those dealt the new story their story.
export class RegionElements {
  private static made?: ElementTemplate;
  static readonly file = 'data/generation/wild/chains.kyrt';
  static get template(): ElementTemplate { return this.made ??= this.read(text); }
  // The file's text read, or another's in its place (a chain, a kind, an option or a story added).
  static read(written: string, file = this.file): ElementTemplate {
    return ElementTemplate.read(written, { file, grounds: ['lake', 'river', ...Object.keys(Zones.kinds)],
      holes: { within: 'id' }, person: { name: 'text', folk: 'word', he: 'word' },
      near: this.near, beside: this.beside, stages: picayunes.stages as Stages });
  }
  // The town that knows of an element, its people, each of whom may bring it up, and its name: the nearest within a
  // long day's walk of it, where there is one. Never the reference game's, which hears of nothing out in the country
  // (OR-1074), but of the one that stands in its own hex (home). Nor is a town's traveller one of them, who may go
  // along with the company, and would then neither say what is heard nor be told how it ended (OR-10642).
  static readonly near: Holes = { innkeeper: 'id', merchant: 'id', priest: 'id', town: 'text' };
  static readonly heard = 8;
  static town(region: Region, { cell, home }: Pick<Element, 'cell' | 'home'>): Values {
    const land = RegionGeography.atlas(region).land;
    const [town] = home ? [home.town] : ReferenceSettlement.others(region).filter(s => s.cell !== undefined)
      .map(s => ({ s, far: Terrain.distance(land, s.cell!, cell) })).filter(t => t.far <= this.heard)
      .sort((x, y) => x.far - y.far).map(t => t.s);
    return town ? Object.fromEntries(Object.entries(this.near).map(([who, type]) =>
      [who, type === 'text' ? town.name : `${town.id}_${who}`])) : {};
  }
  // Who lives beside one of the first town's own, and where: the mill, the pinfold and the gates of the great house all
  // stand in that town's hex (home … always), and each one's story has the others in it (OR-14162).
  static readonly beside = { homemiller: 'person', homemill: 'place', homepinder: 'person', homeporter: 'person' } as const;
  private static livesBeside(elements: readonly Element[], { home }: Element): Values {
    return Object.fromEntries(home ? elements.flatMap(e => e.home && `home${e.kind}` in this.beside
      ? [[`home${e.kind}`, e.id]] : []) : []);
  }
  // The most stories a country's elements have at once: each is a module installed at the start (17 to 25 ms, 43 KB).
  static readonly most = 12;
  // Every element of a country, chain by chain, each after what it grew from: each on one stretch of its ground that
  // can be walked to, with nothing built on it and no road over it where there is one, ranked by its own cell. A ground
  // with none grows nothing (an islet between two lakes).
  static of(region: Region, by = this.template): Element[] {
    const roots = by.roots();
    if (!roots.length) { return []; }
    const open = this.open(region), town = ReferenceSettlement.of(region);
    const grounds = roots.filter(r => !town || !r.stands.only)
      .flatMap(root => this.grounds(region, root.stands.on).map(ground => ({ root, ground })));
    const grown = grounds.flatMap(({ root, ground }) => {
      const id = this.root(root, ground), { odds, named } = root.stands;
      if (Draw.index(`${RegionKey.of(region)}:${id}:stands`, 100) >= odds) { return []; }
      const free = ground.stand.filter(c => open.free.has(c)), quiet = free.filter(c => !open.roads.has(c));
      const [cell] = this.ranked(`${RegionKey.of(region)}:${id}:shore`, quiet.length ? quiet : free);
      return cell === undefined ? [] : this.grow(region, { id, kind: root.kind, root: root.kind, cell,
        values: { ...this.at(region, cell), [named]: ground.name } }, by);
    });
    return [...grown, ...this.home(region, by, new Set(this.stories(region, grown, by).values()))];
  }
  // One chain more where there is the reference game's town, in the town's own hex, of any root that may stand there
  // (home), grown as far as somebody with a story nobody else of the country has: a company back from its deep has
  // somewhere near to go, with no map of the land yet (OR-11113), as its provinces' ways in are there (RegionGates).
  // Drawn after all the rest, it moves nothing of theirs, and is gone to by its own track alone (track): it stands on
  // no stretch of the open country, nor on the map. And one of each root that always has one there (always).
  private static home(region: Region, by: ElementTemplate, told: ReadonlySet<ElementStory>): Element[] {
    const town = ReferenceSettlement.of(region), key = `${RegionKey.of(region)}:home`;
    if (town?.cell === undefined) { return []; }
    const all = by.roots().filter(r => r.stands.home), always = all.filter(r => r.stands.always);
    const may = told.size + always.length >= this.most ? [] : all.filter(r => !r.stands.always);
    return [may, ...always.map(r => [r])].flatMap(roots => {
      const ends = roots.flatMap(root => this.storied(by, [root.kind]).flatMap(path => by.stories(path.at(-1)!)
        .filter(s => !told.has(s)).map(story => ({ root, path, story }))));
      const shared = ends.filter(e => this.shared(e.story));
      const [end] = this.ranked(key, shared.length ? shared : ends, e => `${e.story.kind}:${e.story.name}`);
      return end ? this.standsBy(region, by, town, end) : [];
    });
  }
  // Whether a story has the first town's neighbours in it: it is theirs, and nobody else's of a country that has them.
  private static shared(story: ElementStory): boolean {
    return story.declares.some(d => d.holes.some(h => h.name in this.beside));
  }
  // Whoever lives there, by the ids the country gives them: they tell of the stories past the hex (AfarWord).
  static neighbours(region: Region): string[] {
    return this.of(region).filter(e => e.home && e.option.is === 'person').map(e => e.id);
  }
  private static standsBy(region: Region, by: ElementTemplate, town: Settlement,
    end: { root: Root; path: string[]; story: ElementStory }): Element[] {
    const { on, named, home } = end.root.stands, water = on === 'lake' || on === 'river', out: Element[] = [];
    let at: Omit<Sprung, 'id' | 'kind'> = { root: end.root.kind, cell: town.cell!,
      values: { within: `${town.id}_wood`, [named]: `${town.name} ${home}` },
    home: { town, name: `${water ? 'the ' : ''}${town.name} ${home}` } };
    for (const kind of end.path) {
      const element = this.drawn(region, { ...at, id: `${out.at(-1)?.id ?? 'home'}_${kind}`, kind }, by)!;
      if (!element.door && element.option.is === 'place') { element.door = element.id; }
      out.push(element); at = element;
    }
    const past = out.filter(e => e.option.is === 'place').length - 1;
    out.at(-1)!.home = { ...at.home!, story: end.story, past };
    return out;
  }
  // Every way from a kind down to one that has stories.
  private static storied(by: ElementTemplate, path: string[]): string[][] {
    const kind = path.at(-1)!, on = [...new Set(by.of(kind).flatMap(o => o.spawns.map(s => s.kind)))];
    return [...by.stories(kind).length ? [path] : [], ...on.flatMap(k => this.storied(by, [...path, k]))];
  }
  // A root's id: the first cell of its ground's and its kind, as several may stand on one ground. (A lake's is its cell
  // alone: it is the ground itself, whose cells are water that no other ground has.)
  private static root({ kind, stands: { on } }: Root, { cells }: Ground): string {
    const id = `lk${cells.reduce((a, b) => Math.min(a, b))}`;
    return on === 'lake' && kind === on ? id : `${id}_${kind}`;
  }
  // The country's grounds of a sort: a lake is stood beside, a river or a stretch of wild country (Zones) on.
  private static grounds(region: Region, on: string): Ground[] {
    const { land, lakes, rivers, zones } = RegionGeography.atlas(region);
    if (on === 'lake') {
      return lakes.map(({ cells, naming }) => ({ cells, name: naming.name,
        stand: [...new Set(cells.flatMap(c => RegionTracts.neighbours(c, land.width, land.height)))] }));
    }
    return (on === 'river' ? rivers : zones.filter(z => z.wild === on))
      .map(({ cells, naming }) => ({ cells, name: naming.name, stand: cells }));
  }
  // An element and all it grows, depth first.
  private static grow(region: Region, at: Sprung, by: ElementTemplate): Element[] {
    const element = this.drawn(region, at, by);
    if (!element) { return []; }
    if (!at.door && element.option.is === 'place') { element.door = at.id; }
    return [element, ...element.option.spawns.flatMap(({ kind, odds }) => {
      const id = `${at.id}_${kind}`;
      return Draw.index(`${RegionKey.of(region)}:${id}:grows`, 100) < odds
        ? this.grow(region, { ...element, id, kind }, by) : [];
    })];
  }
  // Where on the land a chain stands, which all that grows in it is told by.
  private static at(region: Region, cell: number): Values {
    return { within: this.within(region, cell) };
  }
  // The cells that can be walked to from the country's towns with nothing built on them (free), and those its roads
  // cross.
  private static open(region: Region): { free: Set<number>; roads: Set<number> } {
    const land = RegionGeography.atlas(region).land, dry = new Set(RegionTracts.cells(region));
    const free = new Set(region.settlements.flatMap(s => s.cell === undefined ? [] : [s.cell]));
    for (const c of free) {
      for (const n of RegionTracts.neighbours(c, land.width, land.height)) { if (dry.has(n)) { free.add(n); } }
    }
    for (const s of RegionTracts.built(region)) { free.delete(s.cell); }
    return { free, roads: new Set(RegionGeography.roads(region).flatMap(r => r.route.cells)) };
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
  // The story each of a country's elements has, by the element's id: whether it has one by its own draw, and which by a
  // deal, none of its rows twice in a country. At most as many as may be (most), each chain's after those of the chains
  // written before it, so that a chain added takes none of theirs; and with room left for those that always stand by
  // the first town.
  static stories(region: Region, elements = this.of(region), by = this.template): Map<string, ElementStory> {
    const key = `${RegionKey.of(region)}:picayune`, out = new Map<string, ElementStory>(), roots = by.roots();
    const always = new Set(roots.filter(r => r.stands.always).map(r => r.kind));
    const kept = !!ReferenceSettlement.of(region);
    const most = this.most - elements.filter(e => e.home?.story && always.has(e.root)).length;
    for (const { kind: root } of roots) {
      const storied = this.ranked(`${key}:kept`, elements.filter(e => e.root === root && !e.home
        && Draw.index(`${key}:${e.id}:storied`, 100) < e.option.storied), e => e.id);
      for (const kind of new Set(storied.map(e => e.kind))) {
        const rows = by.stories(kind).filter(r => !kept || !this.shared(r)), told = [...out.values()];
        const left = rows.filter(r => !told.includes(r)).map(r => r.name);
        const dealt = Draw.deal(`${key}:${kind}`, left, storied.filter(e => e.kind === kind).map(e => e.id));
        for (const [id, option] of [...dealt].slice(0, Math.min(left.length, most - out.size))) {
          out.set(id, rows.find(r => r.name === option)!);
        }
      }
    }
    for (const e of elements) { if (e.home?.story) { out.set(e.id, e.home.story); } }
    return out;
  }
  // Where the elements stand, for the stretch of country each chain is in, chain by chain: gone into by its first
  // place, and seen from afar as the first thing in it that can be.
  static views(region: Region, by = this.template): Standing[][] {
    const all = this.of(region, by).filter(e => !e.home);
    return by.roots().map(({ kind }) => all.filter(e => e.root === kind && e.door === e.id).map(door => {
      const seen = all.find(e => e.door === door.id && e.option.afar);
      return { id: seen?.id ?? door.id, room: door.id, cell: door.cell, ...seen ? { afar: seen.option.afar! } : {} };
    }));
  }
  static standing(region: Region, by = this.template): Standing[] { return this.views(region, by).flat(); }
  // The places among them, each with its cell and what the map shows it as.
  static places(region: Region): { id: string; cell: number; sign?: string }[] {
    return this.of(region).filter(e => !e.home)
      .flatMap(e => e.option.sign ? [{ id: e.id, cell: e.cell, sign: e.option.sign }] : []);
  }
  static lines(region: Region, by = this.template): string[] {
    const elements = this.of(region, by), stories = this.stories(region, elements, by);
    const people = this.people(region, elements);
    return elements.flatMap(e => {
      const values = { ...e.values, ...this.town(region, e), ...this.livesBeside(elements, e), ...people.get(e.id) };
      return [...ElementDeclarations.heard(e.option.declares, stories.get(e.id)?.declares ?? [], values,
        { near: this.near, beside: Object.keys(this.beside) })
        .flatMap(d => ElementLowering.line(e.kind, d, values)), ...this.track(e)];
    });
  }
  // The way to the one in the reference game's own hex, off its wild's edge, as its provinces' ways in go
  // (RegionGates.leads): there to be seen once somebody has brought up the trouble at the end of it.
  // Or seen from there, by a company that has been below, of a kind that says what is (glimpsed).
  private static track({ id, home, door, option }: Element): string[] {
    if (!home?.story) { return []; }
    const values = { t: home.town.id, door: door!, track: JSON.stringify(`the track to ${home.name}`), fact: `${id}_told`,
      off: String(home.past), goes: JSON.stringify(`A track goes off from the edge of the wild to ${home.name}.`) };
    return [...KyrTemplates.group(TownReturn.template, 'returntrack', values, 'elements'),
      ...option.glimpsed ? KyrTemplates.group(TownReturn.template, 'returnglimpse',
        { ...values, id, seen: JSON.stringify(option.glimpsed) }, 'elements') : []];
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
      const whole = this.ranked(`${key}:${e.id}:family`, families[people] ?? families.human!)
        .map(f => `${names[0]!} ${f}`);
      const name = [...names, ...whole].find(n => !taken.has(n)) ?? whole[0]!;
      taken.add(name);
      out.set(e.id, { name, folk: people, he: she ? 'she' : 'he' });
    }
    return out;
  }
}
