import { RegionLetters } from './region-letters';
import { FamilyNames } from '../canon/family-names';
import type { BundleSource } from '../campaign/bundle-source';
import type { BundleRequest } from '../campaign/module-bundle';
import type { CreatureGenerationContext } from '../content';
import type { VocabularyContext } from 'kyr-lang';
import { Surveyors } from './surveyors';
import type { Company, Region, Settlement } from './region-writer';
import type { Placement } from './world-assembler';
import { RegionFaith } from './region-faith';
import { Foundings } from './founding';
import { RegionSites } from './region-sites';
import { RegionRumours } from './region-rumours';
import { RegionGeography } from './region-geography';
import tables from '../../data/origins/tables.json';
import arrivals from '../../data/origins/wanderer/arrivals.json';
import incidents from '../../data/origins/wanderer/incident.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { ModuleSource } from './kyr-values';
import { FirstTurns } from './first-turns';
import type { FirstTurn } from '../first-turn';
import { SettlementWriter } from './settlement-writer';
import { RegionUndertown } from './region-undertown';
import { AtlasOrigins } from './origin-atlas';
import { RegionKey } from './region-key';
import { StoryPeople } from './story-people';
import { DebtShapes } from './debt-shapes';
import { OriginOpenings, type OriginOpening } from './origin-opening';
import { OpeningAfter, type OpeningRooms } from './opening-after';
import { StockOpenings, type StockOpening } from './stock-openings';
import { ReferenceSettlement } from './reference-settlement';
import { ReferenceOrigins } from './reference-origins';

// Why one person has come into a generated country, and who and what there already concerns them: a father who did
// not come home, a debt, an errand for an order, a sick child who needs what they carry. Each origin is a module of
// its own (data/origins/<id>), written against the world it is set in. It binds to people and places the world already
// holds: the drover's family becomes the protagonist's own, a merchant their creditor, a priest the one expecting
// them. It begins the game where the origin says, and states the relationship as facts the world goes on answering.
export interface OriginManifest {
  id: string; title: string; binder: string; source: string; choice: string;
  background?: string; coin?: number; gear?: string[]; kinds?: string[];
  // The lives it is drawn for where the past is not asked (see CreationFlow.circumstance): by calling, by standing
  // (unsaid: every one; a hero's is the standing unchosen). No calling at all: begun by name alone, never drawn (the
  // debt; the owner, 6 December: "These debt openings have got to go", DR-092).
  fits?: { callings?: string[]; standings?: string[] };
  // What is carried in place of the background's trade when another is chosen, so that what the story says the
  // protagonist can do is so (a scribe reads the old script; one who is not carries the brothers' glossary).
  otherwise?: string[];
  // What seeing it through is worth (the debt paid, the copy shown): it was nothing (the play-structure
  // investigation's PT-04).
  experience?: number;
}
// An origin as the creation page offers it; with the background it makes the protagonist, if it makes one.
// kinds: the kinds of past whose lives begin so, beyond its own background's (see CreationFlow.circumstance).
// gear, otherwise: what it puts in their pack (Origins.member), for the life made to be shown as it will set out;
// family: the family it comes home to (Origins.called), for it to be shown by the name it will have.
export interface OriginChoice { id: string; title: string; choice: string; background?: string; kinds?: string[];
  gear?: string[]; otherwise?: string[]; family?: string; fits?: OriginManifest['fits']; opening?: OriginOpening }
// What an origin is bound to in one world: the words its text is filled with, the entities it imports (with their
// types), and where the protagonist begins.
export interface OriginBound { values: Record<string, string>; imports: Record<string, [string, string]>; start: Start }
type Bound = OriginBound;
type Start = NonNullable<Company['start']>;
// The way into a settlement, by its country: its name, the scene of the town coming into sight, and the life going on
// there as one comes (data/origins/tables.json).
interface Way { name: string; way: string; scene: string; now: string }
interface Loaded { manifest: OriginManifest; source: string }

export class Origins {
  static readonly library = 'data/origins/library.json';
  static readonly incidents = KyrTemplates.parse(incidents);
  static async load(base: BundleSource): Promise<Loaded[]> {
    const index = base.resolve(this.library);
    const list = JSON.parse(await base.read(index)) as { origins: string[] };
    return Promise.all(list.origins.map(async file => {
      const at = base.resolve(file, index), manifest = JSON.parse(await base.read(at)) as OriginManifest;
      return { manifest, source: await base.read(base.resolve(manifest.source, at)) };
    }));
  }
  // The origins this world can hold, said as the creation page offers them. In a country with the reference game's
  // settlement, only the lives that begin in it (OR-644, OR-682): "Coming home" had begun at the drover's town and the
  // fever's at the sick child's, where a going-on is set only outside the reference town (ScenarioTowns), so two of
  // four blind lives never saw the old woods. An origin named (a tester's, a spec's) still begins where it binds.
  static choices(loaded: Loaded[], region: Region, placements: Placement[],
    vocabulary: VocabularyContext): OriginChoice[] {
    return loaded.flatMap(o => {
      const bound = this.held(o, region, placements);
      const opening = bound && OriginOpenings.of(this.fill(o.source, bound.values), o.manifest.title, vocabulary);
      const family = this.family(o.manifest, region, placements);
      return bound ? [{ id: o.manifest.id, title: o.manifest.title, choice: this.fill(o.manifest.choice, bound.values),
        ...opening ? { opening } : {}, ...o.manifest.background ? { background: o.manifest.background } : {},
        ...o.manifest.gear ? { gear: o.manifest.gear } : {},
        ...o.manifest.otherwise ? { otherwise: o.manifest.otherwise } : {}, ...family ? { family } : {},
        ...o.manifest.kinds ? { kinds: o.manifest.kinds } : {},
        ...o.manifest.fits ? { fits: o.manifest.fits } : {} }] : [];
    });
  }
  // The origins this world can hold, by their ids alone: none of their texts read, as an opening told is read of one.
  static offered(loaded: Loaded[], region: Region, placements: Placement[]): string[] {
    return loaded.filter(o => this.held(o, region, placements)).map(o => o.manifest.id);
  }
  // What an origin is bound to in this country, where it can hold it.
  private static held(o: Loaded, region: Region, placements: Placement[]): Bound | undefined {
    const found = this.bind(o.manifest.binder, region, placements);
    return found && this.referenced(region, found.start) ? found : undefined;
  }
  // The reasons for coming as the page is told them while the world is made, where a new life there begins first in a
  // stock opening (opening: StockOpenings.chosen's): none tells its opening then, since that opening is not the life's
  // first page (the life is told its reason once it has come out: OpeningAfter) and the country painted
  // behind its words is not where the life is. A forest had risen behind "Inside your shirt is the map you won off a
  // drover", and then the oubliette under the mill came up in the dark (the owner's play, 8 December, OR-8021).
  // In their place, the stock opening's own first lines, where it tells some (StockOpenings.told, OR-8078): the wait
  // while the world is drawn is the life's own first page, over the dark it begins in.
  // Each still tells its own premise first, why the company came, over the same dark (OR-9891: a debt begun in the
  // oubliette was first named when it was called in; the dark had told every life the first origin's lines): only the
  // why, never how it came in, which is the opening's own.
  static told(choices: OriginChoice[], opening?: string, own?: OriginOpening): OriginChoice[] {
    return opening ? choices.map(c => ({ ...c, opening: own && { ...own,
      beats: [...c.opening?.beats.slice(0, 1) ?? [], ...own.beats] } })) : choices;
  }
  // Where an origin begins a life in this country, if it can.
  static begins(binder: string, region: Region, placements: Placement[]): string | undefined {
    return this.bind(binder, region, placements)?.start.place;
  }
  private static referenced(region: Region, start: Start): boolean {
    const s = ReferenceSettlement.of(region);
    return !s || start.place === s.id || start.place.startsWith(`${s.id}_`);
  }
  // The protagonist as the origin makes them: its background (what they know how to do), which is what its story
  // says they are (a scribe of the order reads the old script), and what they carry. One that makes them nothing in
  // particular keeps the trade they chose.
  // The origin's trade is the one set out with unless another was chosen (the owner, 3 November: an aphorist chosen
  // at creation set out a trader, the origin's).
  static member(origin: Pick<OriginManifest, 'background' | 'gear' | 'otherwise'>, member: CreatureGenerationContext,
    chosen = false): CreatureGenerationContext {
    const own = chosen && member.backgroundId, other = !!own && own !== origin.background;
    const gear = [...origin.gear ?? [], ...other ? origin.otherwise ?? [] : []];
    return { ...member, ...origin.background && !own ? { backgroundId: origin.background } : {},
      ...gear.length ? { gear: [...member.gear ?? [], ...gear] } : {} };
  }
  // The protagonist as the origin makes them (see member), and, placed in a family, called as the family is (see
  // FamilyNames): Morgran come home to a brother Travok Strakeln is Morgran Strakeln; one written with a family's
  // name (Morgran Stonehelm) gives the family theirs.
  static protagonist(origin: OriginManifest, chosen: CreatureGenerationContext,
    at: { chosen: boolean; region: Region; placements: Placement[] }): CreatureGenerationContext {
    const { region, placements } = at, member = this.member(origin, chosen, at.chosen);
    // The answer to a letter home is from their own people: by the origin, else by their background (RegionLetters).
    RegionLetters.give(region, origin.id, member);
    return this.called(member, this.family(origin, region, placements));
  }
  // The family an origin comes home to, by the key its names are drawn by.
  private static family(origin: OriginManifest, region: Region, placements: Placement[]): string | undefined {
    const p = origin.binder === 'kin' ? this.placed(placements, 'drover') : undefined;
    const town = p && this.home(region, p.bindings.town ?? '');
    return town && `${RegionKey.town(region, town)}:drover`;
  }
  // Somebody as they are called in that family. The making's last page shows them so too (EngineHero, OR-12855): their
  // ways are drawn by their name, and it had shown Elfred, an inspector, who set out Elfred Underhill, a champion.
  static called<T extends CreatureGenerationContext>(member: T, family?: string): T {
    if (!family || !member.name) { return member; }
    const as = member.pronouns === 'she' || member.pronouns === 'he' ? member.pronouns : 'they';
    return { ...member, name: FamilyNames.household({ key: family, people: member.raceId ?? 'human', roster: '',
      own: member.name, as }).you ?? member.name };
  }
  // The origin's module, written against this world, for the campaign to install after the region.
  // opening: a stock opening the life begins in first; once out of it, the life is told its reason in place of the
  // origin's first watch's lines (see StockOpenings). life: the protagonist as made, whose meeting on the way in is
  // its own (see meeting). turn: the first turn it was asked to open on (FirstTurns), met there in its place.
  static write(o: Loaded, at: { region: Region; placements: Placement[]; protagonist: string; root: string;
    files: Record<string, string>; opening?: StockOpening; life?: CreatureGenerationContext; turn?: FirstTurn })
    : { request: BundleRequest; start: Start; coin: number } | undefined {
    const key = this.meeting(at.region, o.manifest.id, at.life), turn = FirstTurns.of(key, !!at.life?.sign, at.turn);
    // Opening on a turn, one come over the hills is not stopped by the town's own trouble in the same breath.
    const bound = this.bind(o.manifest.binder, at.region,
      turn && o.manifest.binder === 'wanderer' ? [] : at.placements);
    if (!bound) { return undefined; }
    const values = { ...bound.values, protagonist: this.said(at.protagonist), sister: this.sister(at) };
    const prologue = ModuleSource.written(() => this.prologue(bound, at.region, key, turn));
    if (at.turn && !prologue) { throw new Error(`Invalid turn: ${o.manifest.title} begins under a roof`); }
    Object.assign(bound.imports, prologue?.imports);
    const mapped = this.mapped(bound, at.region);
    const opened = at.opening && OpeningAfter.has(at.opening.after, o.manifest.id)
      ? { after: at.opening.after, ...StockOpenings.outside(at.opening, at.region, bound.start) } : undefined;
    Object.assign(bound.imports, opened?.imports);
    const names = Object.keys(bound.imports), dir = `${at.root}/origin`;
    const written = ModuleSource.written(() => this.declared(o, values, { bound, prologue, mapped, opened }));
    const { text, ir } = ModuleSource.filed('origin.kyr', written);
    at.files[`${dir}/origin.kyr`] = text.join('\n');
    if (ir) { at.files[`${dir}/origin.kyr.ir.json`] = ir; }
    at.files[`${dir}/module.json`] = JSON.stringify({ version: 1, source: 'origin.kyr', rules: ['world'],
      ...ir ? { ir: { 'origin.kyr': 'origin.kyr.ir.json' } } : {},
      globals: ['party'], imports: ['party', ...names], ...o.manifest.experience ? { experience: o.manifest.experience } : {},
      // A relation imported (KX-03: the gate's letThrough) is bound by its name, and is no entity to hold a role to.
      roles: Object.fromEntries([['party', { type: 'group' }],
        ...names.filter(n => bound.imports[n]![1] !== 'relation').map(n => [n, { type: bound.imports[n]![1] }])]) });
    return { request: { id: 'origin', bundle: `${dir}/module.json`,
      imports: { party: 'region.party', ...Object.fromEntries(names.map(n => [n, bound.imports[n]![0]])) } },
    start: bound.start, coin: o.manifest.coin ?? 10 };
  }
  // What a lost sister is called, by the country and the life: a name of the protagonist's own people, and nobody
  // else's here (OR-13471: she had had none, in her own letter, on her pin or in the aim).
  private static sister(at: { region: Region; protagonist: string; life?: CreatureGenerationContext }): string {
    const { sister } = FamilyNames.household({ key: `${RegionKey.of(at.region)}:lost`, own: at.protagonist,
      people: at.life?.raceId ?? 'human', roster: 'she:sister', taken: StoryPeople.country(at.region) });
    return sister!.split(' ')[0]!;
  }
  // The origin's module as its writer's lines (OR-8067): the author's Kyr filled as Origins.fill fills it (each word in
  // as it is, and a word's own words filled once more), each of its declarations a value where it is one
  // (KyrTemplates.declared), its head and its closing brace their text; the prologue, an opening's after-words and the
  // map held before that brace. A word that is its line's whole (`{incident}`, `{out}`: lines of Kyr) is put in
  // first, as its lines.
  // opened: the opening the life begins in, where its reason is told once it has come out (OpeningAfter).
  private static declared(o: Loaded, values: Record<string, string>, at: { bound: Bound; prologue?: { lines: string[] };
    mapped: string[]; opened: OpeningRooms & { after: string } | undefined }): string[] {
    const filled = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, this.fill(v, values, 1)]));
    const whole = o.source.replace(/^\{(\w+)\}$/gm, (word, key: string) => filled[key] ?? word);
    const { text, lines: more } = at.opened
      ? OpeningAfter.written(at.opened.after, { ...at.opened, origin: o.manifest.id, values: filled }, whole)
      : { text: whole, lines: [] };
    const lines = text.replace(/\n?\}\s*$/, '').split('\n'), head = lines[0]!;
    // (A template's words are named in small letters alone: any other is put in here, as it is.)
    const body = lines.slice(1).map(l => l.replace(/\{(\w+)\}/g, (whole, key: string) =>
      filled[key] === undefined ? whole : /^[a-z]+$/.test(key) ? `{!${key}}` : filled[key]));
    // The inn, wherever whoever was met on the road goes on to or the origin's aim sends the company, is the origin's
    // once, however many ask for it.
    return [this.fill(head, values), ...KyrTemplates.runs(body, filled, `origin ${o.manifest.id}`),
      ...at.bound.imports.inn ? [ModuleSource.place({ generator: 'origins', construct: 'Place' },
        { id: 'inn', name: 'the inn', kind: 'room' })] : [], ...at.prologue?.lines ?? [], ...more, ...at.mapped,
      '}', ''];
  }
  // A life begun outside the reference game's country is sent across the hex (the drover's ruts, the makers' works,
  // the next town), where no way is drawn without the map of the land. No level can be asked of it first, its reason
  // lying over there: it holds the map from the start, as the way it came (OR-11254).
  private static mapped(bound: Bound, region: Region): string[] {
    if (ReferenceSettlement.of(region)) { return []; }
    bound.imports.mapstart = [`region.${bound.start.place}`, 'place'];
    return ModuleSource.written(() => Surveyors.held());
  }
  // A life that begins on the way into a town meets something going on there first (see FirstTurns, OriginPrologue),
  // its people going on to the town's inn.
  private static prologue(bound: Bound, region: Region, key: string, turn?: FirstTurn)
    : { lines: string[]; imports: Bound['imports'] } | undefined {
    const settlement = this.wayIn(bound, region);
    const met = settlement && FirstTurns.met(turn, { region, settlement, key, approach: 'approach', inn: 'inn' });
    return met?.lines.length ? { ...met, imports: { ...met.imports, inn: this.inn(settlement!) } } : undefined;
  }
  // The town a life begun so comes into by a way in with an inn, where someone is met first (see OriginPrologue).
  private static wayIn(bound: Bound, region: Region): Settlement | undefined {
    const s = region.settlements.find(x => x.id === bound.start.approach?.settlement);
    return s && bound.imports.approach && SettlementWriter.rooms(region, s).taproom ? s : undefined;
  }
  // Who a life begun by this origin meets first, on its way in (the option: dead, carter, pedlar…), if it
  // comes in by one: what its first scene is, beside where it begins.
  static met(origin: OriginManifest, region: Region, placements: Placement[], life?: CreatureGenerationContext)
    : string | undefined {
    const bound = this.bind(origin.binder, region, placements);
    return bound && this.wayIn(bound, region)
      ? FirstTurns.option(this.meeting(region, origin.id, life), !!life?.sign) : undefined;
  }
  // What the meeting on the way in is drawn by: for a life made at creation (born under a sign), the country, the
  // reason for coming and who the life is, so that two lives in one country meet two different things (the owner, 30
  // November: "we really need to add variation"); for a life scripted without one (a spec's, a recorded walk's), the
  // country alone, as it always was.
  static meeting(region: Region, origin: string, life?: CreatureGenerationContext): string {
    const key = RegionKey.of(region);
    return life?.sign ? `${key}:${origin}:${[life.name, life.raceId, life.classId, life.standing ?? '', life.sign].join('|')}`
      : key;
  }
  private static inn(s: Settlement): [string, string] { return [`region.${s.id}_taproom`, 'place']; }
  // The inn and whoever keeps it; in a town with none, the shop and its merchant.
  private static house(region: Region, s: Settlement): Bound['imports'] {
    return SettlementWriter.rooms(region, s).taproom
      ? { inn: this.inn(s), keeper: [`region.${s.id}_innkeeper`, 'group'] }
      : { inn: [`region.${s.id}_shop`, 'place'], keeper: [`region.${s.id}_merchant`, 'group'] };
  }
  // A name as it can stand in the module's text: no braces (which would name an entity, or be filled again as a
  // template word) and its quotes and backslashes escaped (Wen"na and {creditor} broke Begin: the architecture
  // review's A12).
  static said(name: string): string { return name.replace(/[{}]/g, '').replace(/["\\]/g, '\\$&'); }
  // Template words are filled in before the module is read; anything else in braces is the module's own.
  private static fill(text: string, values: Record<string, string>, passes = 2): string {
    let out = text;
    for (let pass = 0; pass < passes; pass++) {
      out = out.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
    }
    return out;
  }
  // A country of the strategic atlas begins only its own lives (see AtlasOrigins).
  private static bind(binder: string, region: Region, placements: Placement[]): Bound | undefined {
    if (region.country) { return AtlasOrigins.bind(binder, region, placements); }
    const referenced = ReferenceOrigins.bind(binder, region, Origins);
    if (referenced !== undefined) { return referenced ?? undefined; }
    switch (binder) {
      case 'kin': return this.kin(region, placements);
      case 'debt': return this.debt(region);
      case 'herbs': return this.herbs(region, placements);
      case 'order': return this.order(region);
      case 'wanderer': return this.wanderer(region, placements);
      case 'map': return this.delve(region, 0);
      case 'lost': case 'wager': return this.lost(region);
      case 'courier': return this.courier(region);
      default: return undefined;
    }
  }
  private static placed(placements: Placement[], scenario: string): Placement | undefined {
    return placements.find(p => p.scenario === scenario && p.rid === 'region');
  }
  // How someone comes into a settlement, by its country; and what its trade looks like from the road.
  static approach(region: Region, s: Settlement): Record<string, string> {
    const a = this.way(region);
    const trade = (tables.trade as Record<string, string>)[s.trade] ?? 'smoke from the chimneys';
    // What is seen of it from the road is what made it: masts at a harbour, the brothers' wall, a fort's gate-tower.
    const sight = Foundings.table.foundings[Foundings.of(region, region.settlements.indexOf(s)).kind].sight;
    return { scene: a.scene.replace('{home}', s.name).replace('{trade}', trade).replace('{sight}', sight), home: s.name,
      // then: what a reason's own find opens after it, where a country says (ReferenceOrigins: OR-1505); else nothing.
      // ended, pinworth: a lost sister's story, seen through with the pin where the country says no more (OR-12835).
      homename: s.name, region: region.name, then: '', ended: 'carries(party, pin)', pinworth: '100',
      // Where work is heard of, as one come over the hills knows it: at the inn, unless the country says (OR-1688).
      hear: ' The inn is the place to ask.' };
  }
  private static way(region: Region): Way {
    return (tables.approach as Record<string, Way>)[region.terrain] ?? tables.approach.forest;
  }
  // Beginning on the way into a settlement, which the region writes for the protagonist, with the life going on there
  // as they come (see RegionWriter.company).
  static arriving(region: Region, s: Settlement): { start: Start; approach: [string, string] } {
    const a = this.way(region);
    return { start: { place: `${s.id}_approach`, approach: { settlement: s.id, name: a.name.replace('{home}', s.name),
      way: a.way, now: a.now.replace('{home}', s.name) } }, approach: [`region.${s.id}_approach`, 'place'] };
  }
  private static home(region: Region, id: string): Settlement | undefined {
    return region.settlements.find(s => s.id === id);
  }
  private static kin(region: Region, placements: Placement[]): Bound | undefined {
    const p = this.placed(placements, 'drover'), s = p && this.home(region, p.bindings.town ?? '');
    if (!p || !s) { return undefined; }
    const { start, approach } = this.arriving(region, s);
    return { values: this.approach(region, s), start, imports: { approach, home: [`region.${s.id}`, 'place'],
      wife: [`${p.instance}.wife`, 'group'], son: [`${p.instance}.son`, 'group'], missing: [`${p.instance}.missing`, 'fact'],
      father_found: [`${p.instance}.found_cart`, 'fact'] } };
  }
  private static debt(region: Region): Bound | undefined {
    const s = region.settlements.find(t => t.size === 'town') ?? region.settlements[0];
    if (!s) { return undefined; }
    const after = this.after(region, s), inn = !!SettlementWriter.rooms(region, s).taproom;
    const near = inn ? this.near(region, s) : {};
    // Told at the inn of the old places round about, the aim is the nearest of them, where there may be what pays.
    // Been to the nearest and still short, the next the innkeeper told of: the gold had led back to the first, spent,
    // again and again (the gold walk, 12 November).
    const drawn = DebtShapes.of(region, s, this.chain(near));
    return { values: { ...this.approach(region, s), merchant: s.merchant, after: after.said, out: drawn.lines,
      lost: (tables.lost as Record<string, string>)[s.trade] ?? 'a cartload of goods', ...drawn.values },
    start: { place: `${s.id}_shop` }, imports: { shop: [`region.${s.id}_shop`, 'place'],
      // Where the creditor says work is asked after; a town with no inn, the shop itself.
      ...this.house(region, s), ...inn ? { told: [`region.${s.id}_country_told`, 'fact'] as [string, string],
        ...drawn.shape === 'salvage' ? near : {} } : {},
      creditor: [`region.${s.id}_merchant`, 'group'], ...after.imports, ...drawn.imports } };
  }
  // The nearest of the old places the innkeeper tells of, for the debt's aim once told (see RegionRumours), and the
  // next two after it.
  private static near(region: Region, s: Settlement): Partial<Record<'near' | 'further' | 'furthest', [string, string]>> {
    const [site, next, last] = RegionRumours.nearest(region, s, RegionRumours.told(region)).map(x => x.site);
    return site ? { near: [`region.${site.id}`, 'place'], ...next ? { further: [`region.${next.id}`, 'place'] } : {},
      ...next && last ? { furthest: [`region.${last.id}`, 'place'] } : {} } : {};
  }
  // The debt's aims over the old places the innkeeper told of, each in turn: the nearest; been to and come back to the
  // shop still short, the next; been to and left still short, the last (M21's PL-27: at Marsh Howe, searched, the aim
  // still named it, nothing was gold, and Palusporta, told of with the others, was never led).
  private static chain(near: Partial<Record<'near' | 'further' | 'furthest', unknown>>): string {
    if (!near.near) { return ''; }
    const told = near.furthest ? 'thrice' : near.further ? 'twice' : 'alone';
    return DebtShapes.written('salvage', { [told]: '1' });
  }
  // What a debt paid leaves (the play-structure investigation's PT-01: a resolution had ended in "Nothing more is
  // asked of you"): the merchant, square, says where there is work for someone with nothing to lose, the makers' work
  // nearest the town, whose name and way the company then knows, and so an aim. A country with no lesser work leaves
  // the debt where it ends.
  private static after(region: Region, s: Settlement): { said: string; imports: Record<string, [string, string]> } {
    // Not the one the inn tells of first, which the debt has sent the company to already: paid, Tuck had said of
    // Seolforfyrd, just come back from, that nobody had been inside it in living memory (Mission 20's second round).
    const first = RegionRumours.nearest(region, s, RegionRumours.told(region))[0]?.site;
    const works = region.sites.filter(w => w.work && !w.work.imperial && !w.work.great && !w.work.deep && w !== first);
    const work = this.nearest(region, s, works);
    const seat = work && RegionGeography.seats(region).find(x => x.site === work);
    if (!work || !seat) { return { said: '', imports: {} }; }
    const where = RegionSites.where(seat, region);
    return { said: ` Then, as you go: 'If you want work, and have the stomach for it: ${work.name}, out in ${where}.`
      + ' Nobody from here has been inside it in living memory. Whatever is in there would sell.\'',
    imports: { named: [`region.${work.id}_named`, 'fact'], found: [`region.${work.id}_found`, 'fact'] } };
  }
  private static herbs(region: Region, placements: Placement[]): Bound | undefined {
    const p = this.placed(placements, 'fever'), s = p && this.home(region, p.bindings.town ?? '');
    const sender = region.settlements.find(t => t.id !== s?.id);
    if (!p || !s || !sender) { return undefined; }
    const { start, approach } = this.arriving(region, s);
    return { values: { ...this.approach(region, s), sender: sender.name }, start,
      imports: { approach, mother: [`${p.instance}.mother`, 'group'], sick: [this.fact('fever.sick', p), 'fact'] } };
  }
  // An order's errand: the old writing at the first of the makers' works that has some, and the priest of the town
  // nearest the order's road (the region's town).
  private static order(region: Region): Bound | undefined {
    const s = region.settlements.find(t => t.size === 'town') ?? region.settlements[0];
    const history = region.history, makers = history?.makers[0];
    const works = region.sites.filter(w => w.work && !w.work.imperial && !w.work.great && w.work.art === makers?.art);
    const work = s && this.nearest(region, s, works);
    if (!s || !makers || !work) { return undefined; }
    const cult = RegionFaith.cults(region)[region.settlements.indexOf(s)]!;
    const seat = RegionGeography.seats(region).find(x => x.site === work)!;
    const where = RegionSites.where(seat, region);
    const holy = Foundings.holyPlace(region, s);
    return { values: { ...this.approach(region, s), work: work.name, cult: cult.name, where,
      priestly: SettlementWriter.called(region, s) }, start: { place: holy },
      imports: { shrine: [`region.${holy}`, 'place'], delving: [`region.${work.id}`, 'place'],
        priest: [`region.${s.id}_priest`, 'group'], named: [`region.${work.id}_named`, 'fact'],
        found: [`region.${work.id}_found`, 'fact'], history: [`region.history_${makers.art}`, 'fact'],
        fate: [`region.history_${makers.art}_fate`, 'fact'] } };
  }
  // Of the makers' works, the nearest the town the errand is told in: the first drawn had been fifteen hours off, which
  // the priest's "Go in daylight" could not mean (play 11).
  private static nearest(region: Region, s: Settlement, works: Region['sites']): Region['sites'][number] | undefined {
    return [...works].sort((a, b) => this.away(region, s, a) - this.away(region, s, b))[0];
  }
  private static away(region: Region, s: Settlement, w: { cell?: number }): number {
    const [x, y] = RegionGeography.spot(region, s.cell!), [a, b] = RegionGeography.spot(region, w.cell!);
    return Math.hypot(a - x, b - y);
  }
  // One who comes over the hills arrives as something is happening: the first of the town's troubles that has an
  // arrival (data/origins/wanderer/arrivals.json), seen on the way in; having seen it, they know what the trouble is.
  private static wanderer(region: Region, placements: Placement[]): Bound | undefined {
    const s = region.settlements[0];
    if (!s) { return undefined; }
    const { start, approach } = this.arriving(region, s), values = this.approach(region, s);
    const met = arrivals.arrivals.map(a => ({ a, p: placements.find(p => p.scenario === a.scenario && p.rid === 'region'
      && p.bindings.town === s.id) })).find(x => x.p);
    if (!met) { return this.unhired(region, s, { values, start, imports: { approach } }); }
    const said = JSON.stringify(this.fill(met.a.text, { home: s.name }));
    // Whoever stops them, by name (the fever's {mother}: heard of as "the child's mother" before any child was spoken
    // of, and met on the green as a stranger with a name: OR-11198).
    const who = Object.entries(met.a.who ?? {});
    const whose = who.map(([id]) => this.incident('whose', { id })).join('');
    // said: the same words, for a life that comes this way only after an opening (data/openings/after.kyrt).
    return { values: { ...values, incident: this.incident('arrival', { said, whose }), said },
      start, imports: { approach, trouble: [this.fact(met.a.fact, met.p!), 'fact'],
        ...Object.fromEntries(who.map(([id, own]) => [id, [`${met.p!.instance}.${own}`, 'group'] as [string, string]])) } };
  }
  // Come over the hills to no trouble in particular, the first aim is the inn, where work is heard of (the owner, 7
  // November: every origin leads plainly into its first goal); a town with no inn leaves the road to the player. And
  // at the inn the work is told: its keeper sends the company to the town's notice, its aim till it is read (OR-12904;
  // each job an aim when its giver is asked, HP-01). Come there, the aim had been seen through on the threshold with
  // nothing said of any work (thorn's Misthythe, round 9's diagnosis of the owner's OR-60).
  private static unhired(region: Region, s: Settlement, bound: Bound): Bound {
    if (!SettlementWriter.rooms(region, s).taproom) { return { ...bound, values: { ...bound.values, incident: '' } }; }
    const told = RegionUndertown.noticed(region, s), keeper = this.said(s.innkeeper);
    return { ...bound, imports: { ...bound.imports, inn: this.inn(s),
      keeper: [`region.${s.id}_innkeeper`, 'group'],
      ...told ? { notice: [`region.${s.id}_u_notice`, 'fact'] as [string, string],
        post: [`region.${s.id}_u_notice_post`, 'thing'] as [string, string] } : {} }, values: { ...bound.values,
      incident: this.incident('unhired', { host: keeper, ...told ? { told: '1' } : {} }) } };
  }
  // What one come over the hills meets on the way in: the author's Kyr (data/origins/wanderer/incident.kyrt; OR-2560).
  private static incident(group: string, values: Record<string, string>): string {
    return KyrTemplates.written(this.incidents, group, values).replace(/\n$/, '');
  }
  // A life drawn to one of the makers' lesser works by something of its own there (a dead man's map, a sister who did
  // not come out of it): the nth nearest the first town, or the nearest, begun on the way into that town,
  // the work named and its way known from the first, so that the aim is on the map; the work's own place imported, for
  // what lies there to be found by searching.
  private static delve(region: Region, nth: number): Bound | undefined {
    const s = region.settlements[0];
    const works = region.sites.filter(w => w.work && !w.work.imperial && !w.work.great && !w.work.deep);
    const near = s ? [...works].sort((a, b) => this.away(region, s, a) - this.away(region, s, b)) : [];
    // Another than the nearest only where it is hardly farther: a sister's barrow nine hours off had made a first
    // goal of a day's walk.
    const pick = near[nth] && s && this.away(region, s, near[nth]) <= 1.5 * this.away(region, s, near[0]!) ? nth : 0;
    const work = near[pick];
    const seat = work && RegionGeography.seats(region).find(x => x.site === work);
    if (!s || !work || !seat) { return undefined; }
    const { start, approach } = this.arriving(region, s);
    // A work of the makers' is gone into by its door (mouth: elsewhere a hole in a vault's wall, ReferenceOrigins).
    return { values: { ...this.approach(region, s), work: work.name, mouth: 'the door',
      where: RegionSites.where(seat, region) }, start,
      imports: { approach, delving: [`region.${work.id}`, 'place'], named: [`region.${work.id}_named`, 'fact'],
        found: [`region.${work.id}_found`, 'fact'] } };
  }
  // A sister gone under: the work, as a map's is, and someone at home to ask of her, whoever keeps its inn (or its
  // merchant, where it has none): followed, the hook had gone quiet with no one to ask (round 6, the register's US-01).
  private static lost(region: Region): Bound | undefined {
    const bound = this.delve(region, 1), s = region.settlements[0];
    if (!bound || !s) { return undefined; }
    const keeper = SettlementWriter.rooms(region, s).taproom ? 'innkeeper' : 'merchant';
    return { ...bound, imports: { ...bound.imports, keeper: [`region.${s.id}_${keeper}`, 'group'] } };
  }
  // A letter carried from over the hills to the merchant of the next town on from the first: begun on the way into
  // the first, the next town on the map; and, delivered, the merchant tells of work near there as a creditor squared
  // does (Origins.after). Its card calls them by their trade there (the herb-wife at Shaykhafar): "the merchant at
  // Shaykhafar" had been a herb-wife when the letter came to her (the blind playtest of 15 November, BL-06).
  private static courier(region: Region): Bound | undefined {
    const s = region.settlements[0], others = region.settlements.filter(t => t !== s && t.cell !== undefined);
    const dest = s?.cell === undefined ? undefined
      : [...others].sort((a, b) => this.away(region, s, a) - this.away(region, s, b))[0];
    if (!s || !dest) { return undefined; }
    const { start, approach } = this.arriving(region, s), after = this.after(region, dest);
    const sender = (tables.senders as string[])[RegionKey.of(region).length % tables.senders.length]!;
    const values = { ...this.approach(region, s), destname: dest.name, merchant: dest.merchant, sender,
      trade: SettlementWriter.trade(dest).role, after: after.said };
    return { values, start,
      imports: { approach, dest: [`region.${dest.id}`, 'place'], addressee: [`region.${dest.id}_merchant`, 'group'],
        ...this.house(region, s), ...after.imports } };
  }
  // A scenario's fact (module.fact, as its hooks name it) where the placement installed it: its modules take their
  // own ids, numbered after the first instance (as WorldAssembler installs them).
  private static fact(ref: string, p: Placement): string {
    const [module, name] = ref.split('.') as [string, string], n = Number(p.instance.match(/\d+$/)?.[0] ?? 1);
    return `${module.replace(/[^A-Za-z0-9]/g, '')}${n > 1 ? n : ''}.${name}`;
  }
}
