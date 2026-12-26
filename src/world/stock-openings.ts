import { DeclaredLines, SceneModules, SceneNames, type Operator } from 'kyr-lang';
import type { BundleSource } from '../campaign/bundle-source';
import type { BundleRequest } from '../campaign/module-bundle';
import type { Company, Region } from './region-writer';
import { OpeningAfter, type OpeningRooms } from './opening-after';
import { StrategicAtlas } from './strategic-atlas';
import { RegionUndertown } from './region-undertown';
import { RegionKey } from './region-key';
import { StoryPeople } from './story-people';
import type { Placement } from './world-assembler';
import type { OriginOpening } from './origin-opening';
import library from '../../data/openings/library.json';

// A stock opening (BRIEF §3.1; the owner, 23 November: two rooms, one person, one ration, one fight, a small hazard,
// then the open world): a short situation a new life begins in, ahead of where its origin begins, chosen at creation
// (Drawn.opening), never by the world, so that a life or a kept play that never chose one begins as it always did.
// Its rooms are the region's, written as a town's way in is (RegionWriter, the company's start), so the life begins in
// one of them; what happens there is a module of its own (data/openings/<id>/opening.kyr) bound to them; and its last
// room's way leads to where the origin begins, which stays the start's place (the town the life belongs to). What the
// origin told in its first watch it tells once the life has come out of it (OpeningAfter, data/openings/after.kyrt).
// binds: what else of the region its module is bound to, by the region's id ({s}: the town's, s1_shrine) and type: the
// people and places a situation it stages is bound to (the undercroft's shrine, its keeper, the barrow it opens on).
// A bind's module: what another installation exports, by its id and export (the ravine's arcology.landing), where the
// opening is staged inside a placed adventure rather than the region's own places.
// A room's within: the place of a placed scenario it is in (the ravine's rooms in the land of the arcology's works,
// by the placement's binding and a part of it: works, land), so that it lies in that place's hex, not the town's;
// where the world has not placed it, the room lies in the town's, so that the opening stands in any start's hex
// (OR-8801: the ravine drawn for a new life in the reference game, where no arcology stands).
// exit: the road from its last room to where the origin begins; none where the module makes its own ways out (the
// oubliette's, gated by Morrow's holding the yard: OR-8022), bound to where the origin begins by {start}.
// {reason} in its source: why the life came, by its origin: the origin's id where the module names a reason for it
// (why_<origin>), else default (the oubliette's reasons, each a fact it reads: OR-8022).
export interface OpeningManifest {
  // source: its Kyr, or its scene script and the Kyr kept beside it (OR-7825), read as one module.
  id: string; title: string; source: string | string[]; start: string;
  // contested: its drama is the life's aim until it is left for the town (ContestedOpening).
  contested?: boolean;
  // holds: the room of its module the company's gear is taken to ({held} in its source: OpeningHeld).
  holds?: string;
  // indoors: a room under a roof above the ground (the mill's grinding floor); under: below it; else open to the sky.
  rooms: { id: string; name: string; under?: boolean; indoors?: boolean; unlit?: boolean;
    within?: { scenario: string; place: string; part?: string } }[];
  binds?: Record<string, { region?: string; module?: string; type: string }>;
  // rules: the rule packages its module reads besides the world's (the oubliette's bonds: the standing of whom Morrow
  // answers to with the company, OR-9160).
  rules?: string[];
  exit?: { from: string; way: string; minutes: number };
  // told: its own first lines, told over the dark while the world is drawn (OR-8078): the observations of its source
  // the life first hears, by their ids, in their order; or, where its script names its pages in words (OR-8097), by
  // the page and how many of its voices ("the pit, dark: its first three voices").
  told?: string[] | string;
}
type Room = Omit<OpeningManifest['rooms'][number], 'within'> & { within?: string };
// The opening as the region writes it: its rooms (ids the region's own), the one the life begins in, and the way from
// the last of them to where the origin begins.
export interface Opened {
  settlement: string; start: string; to: string; rooms: Room[]; contested?: boolean;
  exit?: { id: string; from: string; way: string; minutes: number };
  // The region's own it binds besides its rooms, for the region to export.
  bound?: string[];
}
// after: what each origin tells a life that has come out of it (OpeningAfter), the same for every opening.
export interface StockOpening { manifest: OpeningManifest; source: string; after: string }
type Start = NonNullable<Company['start']>;

export class StockOpenings {
  static readonly library = 'data/openings/library.json';
  // What a new life is begun in: the opening asked for by name; none, asked "none"; else, the one a perk of its own
  // begins it in (perk; the library's perks), or the one its country keeps for every new life there (the strategic
  // atlas's, by the world's first country: Iscoed's adit); else none, and the life begins where its origin does, on the
  // way into its town. Creation asks this for a new life (EngineStarts); a world drawn again for a kept play takes what
  // it was drawn for, and one that never chose an opening has none.
  // Every new life of the reference game had been drawn into the oubliette from 6 to 28 December (DR-092, DR-295); the
  // owner, 28 December: "Get rid of oubliette opening (ideally: it stays but is gated by perks)" (DR-376, OR-10895).
  static readonly none = 'none';
  static readonly perks: Readonly<Record<string, string>> = library.perks;
  // Every opening a life may be asked to begin in, by name, and none.
  static readonly named: readonly [string, ...string[]] = [this.none, ...library.openings.map(f => f.split('/')[0]!)];
  static chosen(seed: string, asked?: string, perk?: string): string | undefined {
    if (asked) { return asked === this.none ? undefined : asked; }
    return this.perks[perk ?? ''] ?? StrategicAtlas.at(seed, 0, 0)?.opening;
  }
  // The opening's own first lines as its source says them (manifest.told), under its title, over the dark: none where
  // it names none, or a line it names is not in its source.
  static told(o: StockOpening): OriginOpening | undefined {
    const told = o.manifest.told;
    // Read in its Kyr, its observations being values (DeclaredLines.text: each line its twin).
    const source = DeclaredLines.text(o.source);
    const beats = typeof told === 'string' ? this.voices(source, told)
      : (told ?? []).map(id => new RegExp(`\\bObserve ${id} at [^"]*"([^"]+)"`).exec(source)?.[1]);
    return beats.length && beats.every(Boolean) ? { title: o.manifest.title, beats: beats as string[], dark: true }
      : undefined;
  }
  // A page's first voices (`the pit, dark: its first three voices`): the lines heard on it, as its script lowers them
  // (its observations heard as a sound, in their order); none where the page holds fewer. Told over the dark to every
  // life, whatever its origin, they are the lines every life hears there: those held by the page's own condition
  // alone, its least guarded. A line guarded besides (an origin's reason: `[when your reason is the loft]`) is some
  // lives' only, and is not counted (the oubliette's rebuild: the loft's reason had been told to every life).
  private static voices(source: string, told: string): (string | undefined)[] {
    const m = /^(.+?):\s*its first (\w+) voices?$/.exec(told.trim());
    const n = m ? ['one', 'two', 'three', 'four', 'five', 'six'].indexOf(m[2]!) + 1 : 0;
    if (!m || n < 1) { return [undefined]; }
    const page = SceneNames.ident(m[1]!);
    const heard = [...source.matchAll(new RegExp(`\\bObserve ${page}_\\d+ at \\S+ as sound when ([^"]*?) "([^"]+)"`, 'g'))]
      .map(x => ({ when: x[1]!.split(/\)\s+and\s+\(/).length, text: x[2] }));
    const least = Math.min(...heard.map(h => h.when)), every = heard.filter(h => h.when === least).map(h => h.text);
    return every.length >= n ? every.slice(0, n) : [undefined];
  }
  static async load(base: BundleSource, id: string): Promise<StockOpening> {
    const { manifest, at } = await this.manifest(base, id);
    return { manifest, source: await this.source(base, manifest.source, at),
      after: await base.read(base.resolve(OpeningAfter.file)) };
  }
  // The opening's manifest by its id, and where it was read.
  private static async manifest(base: BundleSource, id: string): Promise<{ manifest: OpeningManifest; at: string }> {
    const index = base.resolve(this.library);
    const list = JSON.parse(await base.read(index)) as { openings: string[] };
    for (const file of list.openings) {
      const at = base.resolve(file, index), manifest = JSON.parse(await base.read(at)) as OpeningManifest;
      if (manifest.id === id) { return { manifest, at }; }
    }
    throw new Error(`No opening ${id} (${this.library})`);
  }
  // Where each of its declarations was written, by its id as the opening's module installs it (`oubliette__pit_dark_1`:
  // `opening.scene:336`): what each line a command's result tells under its id (the act, each perception) names as
  // its source (the architecture review of 21 December, item 7). Its scripts' alone: a Kyr's declarations name none.
  static async written(base: BundleSource, id: string, actions: readonly Operator[] = []):
    Promise<Record<string, string>> {
    const { manifest, at } = await this.manifest(base, id);
    const paths = (typeof manifest.source === 'string' ? [manifest.source] : manifest.source).map(f => base.resolve(f, at));
    const origins = await SceneModules.origins(paths, base);
    // A repeat question comes from the original topic, even when it has a distinct command identity.
    for (const { identity, recalls } of actions) {
      if (identity?.installation !== id || !recalls) { continue; }
      const line = origins[recalls];
      if (line) { origins[identity.declaration] ??= line; }
    }
    // A question someone puts is said by the rule that puts it (PutQuestions), written where the question is.
    for (const q of actions.flatMap(a => a.answers ? [a.answers.replace(`${id}__`, '')] : [])) {
      if (origins[q]) { origins[`${q}_put`] ??= origins[q]; }
    }
    // Situations and their phases use CommandLineage's record identity. Acts use their installed declaration.
    return Object.fromEntries(Object.entries(origins).map(([k, v]) => [
      k.startsWith('situation:') ? k.replace('situation:', `situation:${id}/`) : `${id}__${k}`, v]));
  }
  // Its source as one module's Kyr: each file read (a scene script lowered), their bodies under the first's head.
  static async source(base: BundleSource, source: string | string[], at: string): Promise<string> {
    const paths = (typeof source === 'string' ? [source] : source).map(f => base.resolve(f, at));
    const read: string[] = [];
    for (const p of paths) { read.push(await base.read(p)); }
    const texts = await SceneModules.lower(paths, read, base);
    if (texts.length === 1) { return texts[0]!; }
    return [texts[0]!.split('\n')[0]!, ...texts.map(t => this.body(t)), '}', ''].join('\n');
  }
  private static body(module: string): string { return module.trimEnd().split('\n').slice(1, -1).join('\n'); }
  // The opening written against this world, ahead of the start its origin gives: its module, and the start with the
  // opening in it (the life in its first room; the way out to where the origin begins).
  static write(o: StockOpening, at: { region: Region; start: Start; root: string; files: Record<string, string>;
    placements?: Placement[]; held?: string[]; lying?: string; origin?: string })
    : { request: BundleRequest; start: Start } {
    const s = this.settlement(at.region, at.start);
    const town = at.region.settlements.find(x => x.id === s)?.name ?? '', m = o.manifest, dir = `${at.root}/opening`;
    const names = m.rooms.map(r => r.id), binds = Object.entries(m.binds ?? {});
    const opening: Opened = { settlement: s, start: this.own(s, m, m.start), to: at.start.place,
      ...m.contested ? { contested: true } : {},
      rooms: m.rooms.map(({ within, ...r }) => ({ ...r, id: this.own(s, m, r.id), name: this.town(r.name, town),
        ...this.placed(within, at.placements ?? []) })),
      ...m.exit ? { exit: { id: this.own(s, m, 'exit'), from: this.own(s, m, m.exit.from),
        way: this.town(m.exit.way, town), minutes: m.exit.minutes } } : {},
      ...binds.some(([, b]) => b.region) ? { bound: binds.flatMap(([, b]) => b.region
        ? [this.bound(b.region, at.region, s, at.start)] : []) } : {} };
    at.files[`${dir}/module.json`] = JSON.stringify({ version: 1, source: 'opening.kyr', rules: ['world', ...m.rules ?? []],
      globals: ['party'], imports: ['party', ...names, ...binds.map(([n]) => n)],
      roles: Object.fromEntries([['party', { type: 'group' }], ...names.map(n => [n, { type: 'place' }]),
        ...binds.map(([n, b]) => [n, { type: b.type }])]) });
    at.files[`${dir}/opening.kyr`] = this.filled(this.town(o.source, town), at.region, s, m.id)
      .replace(/^ *\{held\}\n/m, (at.held ?? []).map(l => `${l}\n`).join(''))
      .replace(/\{held_lying\}/g, at.lying ?? 'false').replace(/\{reason\}/g, this.reason(o.source, at.origin));
    return { request: { id: m.id, bundle: `${dir}/module.json`,
      imports: { party: 'region.party', ...Object.fromEntries(names.map(n => [n, `region.${this.own(s, m, n)}`])),
        ...Object.fromEntries(binds.map(([n, b]) => [n, b.module ?? `region.${this.bound(b.region!, at.region, s, at.start)}`])) } },
    start: { ...at.start, opening } };
  }
  // A region id bound: the town's ({s}), and the way into the deep under it as it is laid out ({deep.mouth}, its first
  // level's mouth; {deep.in}, the room the mouth opens on), which differ by country (a barrow's, an adit's).
  private static bound(id: string, region: Region, settlement: string, start: Start): string {
    const s = region.settlements.find(x => x.id === settlement), entry = s && /\{deep\./.test(id)
      ? RegionUndertown.entry(region, s) : undefined;
    return id.replace(/\{start\}/g, start.place).replace(/\{s\}/g, settlement).replace(/\{deep\.(mouth|in)\}/g, (whole, k: 'mouth' | 'in') => entry?.[k] ?? whole);
  }
  // The place of a placed scenario a room is within (see OpeningManifest), where the world placed it; else none, and
  // the room is the town's.
  private static placed(within: { scenario: string; place: string; part?: string } | undefined,
    placements: Placement[]): { within?: string } {
    const bound = within && placements.find(p => p.scenario === within.scenario && p.rid === 'region')
      ?.bindings[within.place];
    return bound ? { within: within.part ? `${bound}_${within.part}` : bound } : {};
  }
  // The town the life belongs to, whose rooms the opening's are.
  private static settlement(region: Region, start: Start): string {
    return start.approach?.settlement ?? /^(s\d+)_/.exec(start.place)?.[1] ?? region.settlements[0]!.id;
  }
  private static town(text: string, town: string): string { return text.replace(/\{town\}/g, town); }
  // Why the life came, as the module names its reasons (why_<origin>): the origin's own, else the default.
  static reason(source: string, origin: string | undefined): string {
    return origin && new RegExp(`\\bwhy_${origin}:`).test(source) ? origin : 'default';
  }
  // And the country's terrain, and the names of whoever its module brings in drawn from the town's people by the
  // opening's own key ({handhe}, {handshe}: the undercroft's novice), never by the order anything is drawn in.
  private static filled(text: string, region: Region, settlement: string, id: string): string {
    const named = /\{hand(?:he|she)\}/.test(text)
      ? RegionUndertown.named(`${RegionKey.of(region)}:${settlement}:${id}`, StoryPeople.country(region)) : undefined;
    return text.replace(/\{terrain\}/g, region.terrain)
      .replace(/\{(handhe|handshe)\}/g, (whole, k: 'handhe' | 'handshe') => named?.[k].split(' ')[0] ?? whole);
  }
  // A room's id in the region: the town's, the opening's and its own (s1_adit_fall).
  private static own(settlement: string, m: OpeningManifest, room: string): string { return `${settlement}_${m.id}_${room}`; }
  // The opening's rooms by their names in it, and each by its id in the region, for the origin's module, which tells
  // its reason once the life stands outside them (OpeningAfter).
  static outside(o: StockOpening, region: Region, start: Start):
    OpeningRooms & { imports: Record<string, [string, string]> } {
    const rooms = o.manifest.rooms.map(r => r.id), s = this.settlement(region, start);
    return { rooms, contested: o.manifest.contested,
      imports: OpeningAfter.imports(rooms, r => this.own(s, o.manifest, r)) };
  }
  // Where the company is first: the opening's first room, where there is one; else where its origin begins.
  static place(start: Start): string { return start.opening?.start ?? start.place; }
  // The opening's rooms in the region's module: each within the town it opens above, those under the hill dark; the
  // way out of the last to where the origin begins; and its ids, for the module that is bound to them.
  static lines(o: Opened): string[] {
    const q = JSON.stringify;
    return [...o.rooms.map(r => `  Place ${r.id} ${q(r.name)} is room within ${r.within ?? o.settlement} `
      + `${r.under ? 'underground' : r.indoors ? 'indoors' : 'outdoors'}.`),
    ...o.rooms.filter(r => r.unlit).map(r => `  Initially Assert unlit(${r.id}).`),
    ...o.contested ? o.rooms.map(r => `  Initially Assert contested(${r.id}).`) : [],
    ...o.exit ? [`  Passage ${o.exit.id} ${q(o.exit.way)} is road between ${o.exit.from} and ${o.to} taking `
      + `${o.exit.minutes} minutes.`] : []];
  }
  static ids(o: Opened | undefined): string[] {
    return o ? [...o.rooms.map(r => r.id), ...o.exit ? [o.exit.id] : [], ...o.bound ?? []] : [];
  }
}
