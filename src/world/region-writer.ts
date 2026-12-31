import type { BundleRequest } from '../campaign/module-bundle';
import type { BundleSource } from '../campaign/bundle-source';
import type { CountryCache } from '../campaign/country-cache';
import { CountryWritings } from './country-writings';
import { TextHash } from 'kyr-lang';
import { RegionMarket } from './region-market';
import { ModuleSource, type VocabularyContext } from 'kyr-lang';
import { RegionNews } from './region-news';
import { CountryLines } from './country-lines';
import { Turns } from './turns';
import { RegionIds } from '../region-ids';
import type { Landmark } from './region-land';
import { RegionExplore } from './region-explore';
import { RegionBounds } from './region-bounds';
import { RegionElements } from './region-elements';
import { RegionGeography } from './region-geography';
import { RegionPeoples } from './region-peoples';
import { RegionRumours } from './region-rumours';
import { RegionShut } from './region-shut';
import { RegionUndertown } from './region-undertown';
import { ReferenceSettlement } from './reference-settlement';
import { Village } from './village';
import { DeepWrong } from './deep/deep-wrong';
import { FirstAims } from './first-aims';
import { RegionOutskirts } from './region-outskirts';
import { RegionPractitioners } from './region-practitioners';
import { TownHires } from './town-hires';
import { RegionPleasures } from './region-pleasures';
import { RegionWaterside } from './region-waterside';
import { RegionAfoot } from './region-afoot';
import { RegionEncounters } from './region-encounters';
import { RegionRoom } from './region-room';
import { RegionTies } from './region-ties';
import { RegionThreads } from './region-threads';
import { RegionZones } from './region-zones';
import { RegionBorders } from './region-borders';
import { RegionGates } from './region-gates';
import type { Province } from './provinces';
import type { Atlas } from './land/atlas';
import type { Side } from './land/borders';
import type { After } from './countries';
import type { Great } from './world-shape';
import type { History } from './history/histories';
import type { CalendarStart } from '../time/calendar';
import { SettlementWriter } from './settlement-writer';
import { RegionRecruits } from './region-recruits';
import { KyrTemplates } from './kyr-template';
import { CommunityWriter } from './community/community-writer';
import { RegionChart } from './region-chart';
import { RegionQuarters } from './region-quarters';
import { ModuleCanon } from '../campaign/module-canon';
import { StockOpenings, type Opened } from './stock-openings';
// A generated region (the Deem `region` generator's output, plus sites scenarios asked for) written as an ordinary
// Kyr module: settlements as their founding made them (see SettlementWriter), roads between them, and a track out to
// each site. Every
// entity it writes is exported under its own id, so scenarios bind to it like any other module.
// A generated name: what it is made of, and what it means in which tongue (see PlaceNames).
interface Naming { feature?: string; affix?: string; gloss?: string; tongue?: string }
export interface Settlement extends Naming {
  id: string; name: string; size: string; trade: string; inn: string;
  innkeeper: string; priest: string; merchant: string; traveller: string; calling: string;
  // What kind of merchant the settlement's trade supports (a smith where tin is mined, a salter where salt is
  // boiled): a row of the Deem table merchantType, which says what they stock and buy.
  merchantType?: string;
  // Its folk, each of its people's ancestry, and how a lesser people came to live there (see RegionPeoples).
  folk?: string; people?: Partial<Record<'innkeeper' | 'priest' | 'merchant' | 'traveller', string>>; came?: string;
  // Whether each of its innkeeper, priest, merchant and traveller is he or she, drawn apart from all else about them.
  pronouns?: Partial<Record<'innkeeper' | 'priest' | 'merchant' | 'traveller', string>>;
  // The cell of the region's atlas it stands on.
  cell?: number;
  // The canon's identity it is, where it is a city of the canon (Dun Rìerdan: dun_ri), seated there (see WorldShape).
  seat?: string;
}
// A site: what it is and what it is called, and where: its cell, and the wild country (and part of it) it is in.
export interface Site extends Naming { id: string; kind: string; name: string; hours: number; near?: string;
  cell?: number; zone?: string; part?: number;
  // Its old name, where the starting country calls it by its Common meaning (see OldPlaces): learned by reading it.
  old?: string;
  // The makers' work it is, if it is one (see Histories): by which plan and art.
  // A work's: its plan, its makers' art, and the name its makers gave it (`made`), which the folk wore down.
  work?: { plan: string; art: string; made?: string; great?: boolean; deep?: boolean; imperial?: boolean } }
export interface Region extends Naming {
  // The name its draws are seeded by, where it is called otherwise (RegionKey); called apart (PlaceNames.calledApart).
  name: string; key?: string; called?: Naming; terrain: string; ancestry: string; domain: string; deity: string;
  settlements: Settlement[]; sites: Site[]; wonder: { kind: string; description: string };
  // The region's named land (see RegionLand): its river, lake, peak, pass or wood. Its peoples, majority first.
  land?: Landmark[]; peoples?: string[];
  // The day the company arrives, which decides the season and each day's weather (see RegionWeather).
  calendar?: CalendarStart;
  // Its land, settlements, roads and wild country (see Atlases).
  atlas?: Atlas;
  // Who made things in it before its folk, what they made, and who came after (see Histories).
  history?: History;
  // Where it lies in its world, and what the folk call the country beyond each of its borders (see WorldGrid).
  at?: [number, number];
  // The great region of the world it is part of, if it is (see WorldShape), and the side of it that falls to a great
  // sea, if one does.
  great?: Great; shore?: Side;
  // The city of the canon built in it, if one is: its chief town is the city (see WorldShape.seat).
  seat?: { identity: string; name: string };
  // The country of the strategic atlas it is, where its world is one of the atlas's (see StrategicAtlas).
  country?: string;
  // One with no road over into it from here (an authored country entered from another side) is closed, and the
  // folk may know the country it is entered from (way). A sea is closed too: the march toward it is its shore.
  beyond?: Partial<Record<Side, { name: string; terrain: string; rumour?: string; heard?: string; topic?: string;
    notice?: { name: string; text: string; talk: string }; after?: After; closed?: boolean;
    way?: string; skyline?: string; sea?: boolean }>>;
  // The authored countries its folk have heard of further off, beyond the countries next to theirs (Countries.further).
  further?: { side: Side; via: string; then: Side; name: string; terrain: string; far: string; id: string }[];
  // Its provinces: authored adventures installed as parts of it, each entered by its way in (see Provinces).
  provinces?: Province[];
  // The paintings the world's people hold already, where it is a country drawn beyond the march: its own people are
  // painted in one of them only where none else fits (see CommunityWriter.likenessOf).
  held?: string[] | undefined;
  // The names the people of the stories placed in it have of their authors (see StoryPeople): none of its own people
  // is given one.
  reserved?: string[];
  // The answer to a letter home, from the company's own people (see RegionLetters), where its life has a start.
  letter?: { from: string; news: string };
  // How the protagonist's life began (an origin's id), where one did (see RegionLetters.give).
  origin?: string | undefined;
  // The world's seed it was drawn in (see WorldAssembler.region).
  world?: string;
  // The debt's chain where it is fixed, not drawn (see DebtShapes).
  chain?: string | undefined;
  // What an inn's count of the old places says of a site a kit's placement has made its own, by the site's id
  // (Placement.told; see RegionHeld).
  told?: Record<string, string>;
}
// The region's people who pass news on, by the channel they carry it through.
export interface Carrier { id: string; settlement: string; channel: 'tavern' | 'temple' | 'market' | 'road' }
// A company member's old acquaintance, from their background: a carrier who passes on news of that channel heard
// anywhere in the region, and who is introduced where they are found.
// The company as the region declares it: how many, the old acquaintances its members have here, and for one
// protagonist, where they begin (a room, or a way into a settlement written for them) and the coin they carry.
export interface Company {
  size: number; contacts: Contact[]; coin?: number;
  // opening: a stock opening the life begins in, ahead of where its origin begins (see StockOpenings).
  start?: { place: string; approach?: { settlement: string; name: string; way: string; now?: string };
    opening?: Opened };
}
export interface Contact {
  member: string; background: string; channel: Carrier['channel']; carrier: string; room: string; text: string;
  // What the contact has heard that brought the member here: a rumour of one of the region's troubles.
  concern?: string;
}

// Who comes into a country, the sites its stories have taken, and the words it is written in.
interface Comers { company: Company | null; taken: Record<string, string>; vocabulary: VocabularyContext }
// kept: the countries a player's starts keep, by which its own lines are kept for the lives after.
interface Making extends Comers { kept?: CountryCache | undefined }
// A country's own lines, but for what its inns count of the country round (RegionRumours), which stands between these
// two and is said as the country is filed; and with them the deep under its woods and who comes into it.
interface OwnLines { ahead: string[]; rest: string[] }
export interface RegionLines extends OwnLines { deep: string[]; company: string[] }
// A country's manifest, or its company's part's: what each exports, and what is fixed of it for the kits.
interface RegionManifest { version: 1; source: string[]; rules: readonly string[]; globals: string[]; canon: string[];
  imports?: string[]; roles?: Record<string, { type: string }>; exports: Record<string, string>;
  assembly: { commitments: string[][] }; chart?: object }
export interface RegionManifests { country: RegionManifest; comers?: RegionManifest }

export class RegionWriter {
  static readonly id = RegionIds.region;
  static carriers(region: Region): Carrier[] {
    return region.settlements.flatMap(s => [
      { id: `${s.id}_innkeeper`, settlement: s.id, channel: 'tavern' as const },
      { id: `${s.id}_traveller`, settlement: s.id, channel: 'road' as const },
      { id: `${s.id}_priest`, settlement: s.id, channel: 'temple' as const },
      { id: `${s.id}_merchant`, settlement: s.id, channel: 'market' as const }]);
  }
  // The peoples of a region as they are spoken of, those with a settlement first: "dwarven folk, gnomes and humans".
  static peoples(region: Region): string {
    const folk = [...new Set([...region.settlements.map(s => s.folk ?? region.ancestry), ...region.peoples ?? []])]
      .map(a => RegionPeoples.word(a));
    return folk.length > 1 ? `${folk.slice(0, -1).join(', ')} and ${folk.at(-1)}` : folk[0] ?? 'folk';
  }
  // The settlement each site is reached from: the one it names, or one by turns.
  static near(region: Region, site: Site): Settlement { return RegionGeography.near(region, site); }
  // A region beyond the first (company null) has no company of its own: the one company comes to it from the others.
  static source(region: Region, company: Company | null, taken: Record<string, string>,
    vocabulary: VocabularyContext): string {
    // One text whole (a fixture, an author's look): what was declared as values written as its Kyr.
    const { ahead, rest } = Turns.whole(this.stepped(region, taken, vocabulary));
    const own = [...ahead, ...RegionRumours.lines(region), ...rest];
    const body = ModuleSource.text([...own, ...this.deep(region, company),
      ...RegionQuarters.repointed(region, own, this.company(region, company))]);
    return [this.head(this.id, region.name), ...body, '}'].join('\n');
  }
  // The same, as the files of one module: the country in parts small enough to be read one at a time, then who
  // comes into it in a file of its own, so that the country reads the same whoever comes (see ModuleBundle.warm).
  // The country's own kinds of thing and creature come first, in the first file: a file is read on its own, and an
  // item of one site may be written in a file before the one its kind was declared in (wren's chalice, two works'
  // own, was placed in a file before its kind's; in the browser, with no kinds left over from another start, Begin
  // failed on it).
  static files(region: Region, company: Company | null, taken: Record<string, string>, vocabulary: VocabularyContext):
    Record<string, string> {
    return this.filed(region, this.lines(region, { company, taken, vocabulary }));
  }
  // A country's lines, as values where they can be (its templates' sections filled so: ModuleSource.written).
  static lines(region: Region, at: Making): RegionLines {
    CommunityWriter.afresh(region);
    return this.come(region, at.company, ModuleSource.written(() => this.own(region, at)));
  }
  // The same of a country beyond the first, a writer at a time, the loop given its turns between them (Turns).
  static async turned(region: Region, taken: Record<string, string>, vocabulary: VocabularyContext, turns: Turns):
    Promise<RegionLines> {
    CommunityWriter.afresh(region);
    const own = await turns.through(this.stepped(region, taken, vocabulary), run => ModuleSource.written(run));
    await turns.take();
    return this.come(region, null, own);
  }
  // The deep under its woods and who comes into it, written after its own lines.
  private static come(region: Region, company: Company | null, own: OwnLines): RegionLines {
    return { ...own, deep: company ? ModuleSource.written(() => [...this.deep(region, company), ...this.told('beyond')]) : [],
      company: RegionQuarters.repointed(region, [...own.ahead, ...own.rest],
        ModuleSource.written(() => this.company(region, company))) };
  }
  static filed(region: Region, lines: RegionLines): Record<string, string> {
    return Object.fromEntries(Turns.whole(this.filing(region, lines)));
  }
  // The module's files, a file at a time: what its inns count of the country round said here, once the kits placed in
  // it have made some of those places their own (region.told).
  static *filing(region: Region, lines: RegionLines): Generator<void, [string, string][]> {
    const head = this.head(this.id, region.name), parts: string[][] = [[]], out: [string, string][][] = [];
    const body = [...lines.ahead, ...ModuleSource.written(() => RegionRumours.lines(region)), ...lines.rest];
    const own = body.filter(l => ModuleSource.ownKind(l));
    // A file ends only where a statement does: a rule whose words come on the line after its condition had been cut
    // between them (a rover's coming, 11 November: the drowned stair's country failed to parse).
    let depth = 0, size = 0, ended = true, read = 0;
    for (const line of [...own, ...body.filter(l => !ModuleSource.ownKind(l))]) {
      if (++read % 200 === 0) { yield; }
      if (depth === 0 && ended && size > 40000 && !ModuleSource.follows(line)) { parts.push([]); size = 0; }
      // (A declaration made as a value counted as its Kyr, so that the files part where the text's would.)
      const value = ModuleSource.is(line);
      parts.at(-1)!.push(line); size += value ? ModuleSource.width(line) : line.length;
      depth += value ? 0 : RegionWriter.braces(line);
      // A value is a whole declaration, as its Kyr's line ends one.
      ended = value || /[.}]$/.test(line.trim()) || line.trim().startsWith('//');
    }
    // What a writer declared as values (ModuleSource) goes beside its file, not in it: its declarations, each at the
    // character its line would have begun at (nothing of it in the text), and their Kyr for inspection, never parsed
    // (AX-04, generated-ir.md).
    // Who comes in is written so too (the undertown's sections, filled as values: OR-1900), as a module of its own
    // installed as a part of the country's (RegionWriter.part); the country names the company it stands in for as
    // the one a country beyond does, after the deep under its woods (deep.kyr).
    const named = [...parts.map((p, i) => [i ? `region-${i + 1}.kyr` : 'region.kyr', p] as const),
      ...lines.deep.length ? [['deep.kyr', lines.deep] as const] : [], ['company.kyr', lines.company] as const];
    for (const [name, said] of named) { yield; out.push(this.file(head, name, said)); }
    return out.flat();
  }
  // One file of the module: its text, and what was declared beside it as values (with their Kyr, for inspection).
  private static head(id: string, name: string) { return `Module ${id} ${JSON.stringify(name)} {`; }
  // A site unearthed in a country already installed. Keep its template declarations beside its Kyr
  // exactly as for a country's files, with the same bindings to the player and the land.
  static site(id: string, name: string, imports: string[], lines: string[]): Record<string, string> {
    const head = this.head(id, name);
    const files = this.file(head, 'site.kyr', lines);
    return { [`${id}/module.json`]: JSON.stringify({ version: 1, source: 'site.kyr', imports,
      rules: ['core', 'belongings', 'inhabitants', 'probing', 'exploring', 'canon', 'elements'],
      ...this.ir(files.map(([path]) => path)) }),
    ...Object.fromEntries(files.map(([path, text]) => [`${id}/${path}`, text])) };
  }
  private static file(head: string, name: string, lines: string[]): [string, string][] {
    const { text, ir, kyr = '' } = ModuleSource.filed(name, lines, head.length + 1);
    return [[name, [head, ...text, '}'].join('\n')], ...ir
      ? [[`${name}.ir.json`, ir], [`${name}.ir.kyr`, kyr]] as [string, string][] : []];
  }
  // A file the module reads as Kyr (not what stands beside one for inspection, nor its declarations made as values).
  static readsAsKyr(name: string): boolean { return !/\.ir\.(json|kyr)$/.test(name); }
  // How many blocks a line opens, less those it closes, outside its quoted text.
  private static braces(line: string): number {
    return [...line.replace(/"(?:[^"\\]|\\.)*"/g, '')].reduce((n, c) => n + (c === '{' ? 1 : c === '}' ? -1 : 0), 0);
  }
  // The country's own lines, written once for a country as it stands (the same whoever comes into it: OR-4544), each
  // caller its own copy. Kept only by the countries a player's starts keep (CountryWritings), with how they were
  // written (as their Kyr, as values) and by which words.
  private static own(region: Region, { taken, vocabulary, kept }: Making): OwnLines {
    if (!kept) { return Turns.whole(this.stepped(region, taken, vocabulary)); }
    const key = TextHash.of(JSON.stringify([region, taken, vocabulary.id, ModuleSource.mode]));
    return this.owns.take(kept, key, region, () => Turns.whole(this.stepped(region, taken, vocabulary)));
  }
  private static readonly owns = new CountryWritings<OwnLines>('lines',
    ({ ahead, rest }) => ({ ahead: [...ahead], rest: [...rest] }));
  // A writer at a time, and then each town's quarters, by the places it was written with (see RegionQuarters): its
  // places in another quarter opening off that quarter's heart, not off the green.
  private static *stepped(region: Region, taken: Record<string, string>, vocabulary: VocabularyContext):
    Generator<void, OwnLines> {
    RegionNews.begin(region);
    try {
      const ahead = yield* Turns.gathered(CountryLines.before(region, taken));
      const rest = yield* Turns.gathered(CountryLines.after(region, taken, vocabulary));
      const laid = RegionQuarters.laidOut(region, [...ahead, ...rest]);
      return { ahead: laid.slice(0, ahead.length), rest: laid.slice(ahead.length) };
    } finally { RegionNews.end(region); }
  }
  // The notice of the troubles of the town the company begins in, for an origin that sends it there (Origins.unhired).
  private static notice(region: Region, company?: Company): string[] {
    const t = company?.start?.approach?.settlement ?? /^(s\d+)_/.exec(company?.start?.place ?? '')?.[1];
    const home = company && (region.settlements.find(s => s.id === t) ?? region.settlements[0]);
    return home && RegionUndertown.noticed(region, home) ? [`${home.id}_u_notice`, `${home.id}_u_notice_post`] : [];
  }
  // The workings under that town, which the First Aims recognise being gone into (FirstAims, OR-443).
  private static workings(region: Region, company?: Company): string[] {
    if (!company?.start) { return []; }
    const home = FirstAims.home(region, company.start), { found, explored } = FirstAims.rooms(region, home);
    return [...found, ...explored].map(r => `${home!.id}_u_${r}`);
  }
  // The deep under the reference game's woods (RegionUndertown's catacombs there, sized by no company): the country's,
  // which its shrine's lost bell lies in and its merchant asks after, written with the company's lines it once was
  // among, after the country's own (OR-4544). And the woods' finds (RegionExplore), and the edge of the hex walked out
  // to (RegionBounds, OR-11254).
  private static deep(region: Region, company: Company | null): string[] {
    const town = ReferenceSettlement.of(region);
    return company && town ? [...RegionUndertown.lines(region, town), ...RegionExplore.lines(region, town),
      ...RegionBounds.lines(region, Village.town(region) ?? town)] : [];
  }
  // Who comes into the country, and where: a region beyond the first has no company of its own.
  private static company(region: Region, company: Company | null): string[] {
    const lines: string[] = [];
    if (!company) { return [...this.told('beyond'), ...region.settlements.flatMap(t => RegionShut.inn(region, t))]; }
    company.contacts.forEach((c, i) => lines.push(...this.told('tie', { n: `${i + 1}`, room: c.room,
      text: JSON.stringify(c.text) })));
    // One protagonist begins where their origin says: a room of a settlement, or the way into it, where some life of
    // the town is going on as they come: what the place opens on once an opening has told the town coming into sight
    // (OWN-17; OWN-18's sign of current life).
    const a = company.start?.approach;
    if (a) { lines.push(...this.told('approach', { t: a.settlement, name: a.name, way: a.way, now: a.now ?? '' })); }
    // Under the town the company begins in, an adventure a step from its door (see RegionUndertown).
    if (company.start?.opening) { lines.push(...StockOpenings.lines(company.start.opening)); }
    const home = RegionPractitioners.home(region, company);
    // The reference game's town has none of the rest: no Hall nor hill above it, no pastimes and nothing afoot on its
    // heart (see ReferenceSettlement); its room is the loft let once the company has been below (OR-1130). The deep
    // under its woods is the country's (deep), whoever comes.
    lines.push(...ReferenceSettlement.is(region, home) ? [] : RegionUndertown.lines(region, home, company.size),
      ...ReferenceSettlement.is(region, home) ? RegionRoom.reference(home, RegionUndertown.board(region, home))
        : [...RegionRoom.lines(region, home, RegionUndertown.board(region, home)),
          ...RegionOutskirts.lines(region, home, company.size)],
      // A few pleasant things to do on every settlement's green (see RegionPleasures).
      ...ReferenceSettlement.others(region).flatMap(t => RegionPleasures.lines(region, t, home.id)),
      // And at a waterside, a boat lent, a riddle chalked and a view to draw, and a lead to the nearest found at the
      // first town's landing (see RegionWaterside).
      ...RegionWaterside.all(region),
      // And something going on there that moves on by the days, with or without the company (see RegionAfoot).
      ...ReferenceSettlement.others(region).flatMap(t => RegionAfoot.lines(region, t)),
      // And, rarely, a happening on a drawn day, uncovered by asking, the first town's too (see RegionEncounters).
      ...region.settlements.flatMap(t => RegionEncounters.lines(region, t)),
      // And what its inns keep shut (the shops' and the shrines' are the country's: CountryLines).
      ...region.settlements.flatMap(t => RegionShut.inn(region, t, home)),
      ...RegionTies.lines(region), ...RegionThreads.lines(region), ...RegionMarket.letters(region),
      // And one of each calling who would come along, where the town has nobody of it already (DR-487; TownHires): the
      // village's town has them in the country's own lines, whoever begins there (CountryLines).
      ...home === Village.town(region) ? [] : TownHires.lines(region, home, company.start?.place));
    lines.push(...this.told('company', { name: company.size > 1 ? 'Your company' : 'You', size: `${company.size}`,
      at: company.start ? StockOpenings.place(company.start) : `${region.settlements[0]!.id}_green`,
      coin: `${company.coin ?? 12}` }));
    return lines;
  }
  // The company's own lines, in the author's words (data/generation/scenes/travellers.kyrt).
  private static told(group: string, values: Record<string, string> = {}): string[] {
    return KyrTemplates.declaredWhere(RegionRecruits.template, group, values, 'travellers');
  }
  static terrain(t: string): string { return RegionGeography.terrain(t); }
  // What a name means, when it was given in the folk's own tongue: " The name is Westron for “cold hill”."
  private static meaning(place: { gloss?: string; tongue?: string }): string { return RegionGeography.meaning(place); }
  // The module manifest: the world rules, every place and person exported under its own id, and what the assembler
  // is told about it: the terrain, which rooms are on the roads, what kind each site is and which a scenario took.
  // A region beyond the first imports the one company from the first. Every one is a country of Imbar, the world's
  // own (data/imbar), as the authored countries beyond its marches are: the road over a march is no planar crossing.
  // The region's module put into a world's files: its manifest and its parts (filed).
  // A country with a company of its own has the company's part apart (company.json): its own module, installed
  // after the country's as a part of it (ModuleExtension, OR-4544), so that the country reads the same whoever comes.
  static put(files: Record<string, string>, dir: string, parts: Record<string, string>,
    { country, comers }: RegionManifests): void {
    const names = Object.keys(parts), own = comers ? names.filter(n => !n.startsWith('company.kyr')) : names;
    files[`${dir}/module.json`] = JSON.stringify({ ...country, source: own.filter(n => RegionWriter.readsAsKyr(n)),
      ...this.ir(own) });
    if (comers) {
      files[`${dir}/${RegionWriter.partFile}`] = JSON.stringify({ ...comers,
        ...this.ir(names.filter(n => !own.includes(n))) });
    }
    for (const [name, text] of Object.entries(parts)) { files[`${dir}/${name}`] = text; }
  }
  // The country's manifest and, where a company comes into it, its part's.
  static manifests(region: Region, { company, taken, beyond }: { company: Company | null;
    taken: Record<string, string>; beyond?: boolean | undefined }): RegionManifests {
    return { country: this.manifest(region, taken, beyond),
      ...company ? { comers: this.partManifest(region, company) } : {} };
  }
  // What a campaign's manifest says of its country made ahead of who comes (CountryCache): what its country is, and,
  // where it holds placements back, where the company begins as the country names it (the town its start is in).
  static ahead(files: Record<string, string>, at: { region: Region; company: Company; life: BundleRequest[];
    root: string; lazy: boolean }): { country: string; start?: string } {
    return { country: this.made(files, at.life.map(r => r.bundle.slice(r.bundle.indexOf(at.root)))),
      ...at.lazy ? { start: `${this.id}__${RegionPractitioners.home(at.region, at.company).id}` } : {} };
  }
  // What a world's country is, as written (CampaignManifest.country): its files but the company's part and who comes
  // (the modules of the bundles given, the start's: their directories), by their texts.
  static made(files: Record<string, string>, life: readonly string[]): string {
    const dirs = life.map(b => b.replace(/[^/]*$/, '')).filter(d => !d.endsWith('/region/'));
    const own = Object.entries(this.country(files)).filter(([p]) => !dirs.some(d => p.startsWith(d)));
    return TextHash.of(own.sort(([a], [b]) => a < b ? -1 : 1).map(([p, t]) => `${p}\u0000${TextHash.of(t)}`).join('\n'));
  }
  // A world's files but the company's part of its country (company.kyr, and what stands beside it).
  static country(files: Record<string, string>): Record<string, string> {
    return Object.fromEntries(Object.entries(files).filter(([p]) => !/\/region\/company\./.test(p)));
  }
  // What of a module's files stands beside each as its values (ModuleSource), by the file's name.
  private static ir(names: string[]): { ir?: Record<string, string> } {
    const listed = names.filter(n => n.endsWith('.ir.json'));
    return listed.length ? { ir: Object.fromEntries(listed.map(n => [n.replace(/\.ir\.json$/, ''), n])) } : {};
  }
  // The company's part of a country: its manifest's name beside the country's; and the requests that install the
  // country, then its company's part after it, as a part of it.
  static readonly partFile = 'company.json';
  static requests(root: string, base: BundleSource): BundleRequest[] {
    return [{ id: this.id, bundle: base.resolve(`${root}/region/module.json`) },
      { id: `${this.id}-company`, bundle: base.resolve(`${root}/region/${this.partFile}`), under: this.id }];
  }
  // The company's part: what it declares that the country's other modules name (its approach, its opening, the
  // home town's workings and notice, the home town's own people), and what is fixed of those people for the kits.
  private static partManifest(region: Region, company: Company): RegionManifest {
    const own = RegionPractitioners.own(region, company);
    const ids = [...this.companyIds(region, company), ...own.map(p => p.id)];
    return { version: 1, source: ['company.kyr'], rules: RegionWriter.rules, globals: ['party'],
      canon: this.canon(region), exports: Object.fromEntries(ids.map(id => [id, id])),
      assembly: { commitments: own.flatMap(p => [['practises', p.id, p.craft], ['dwells', p.id, p.at],
        ...p.written ? [['written', p.id]] : []]) } };
  }
  private static readonly rules = ['world', 'elements', 'devotion', 'arcana', 'bonds', 'roles'];
  // The canon a country names: Imbar, and the canon's cities seated in it.
  private static canon(region: Region): string[] {
    return [ModuleCanon.imbar, ...region.settlements.flatMap(s => s.seat ? [s.seat] : [])];
  }
  // The ids the company's own lines declare, which the country's other modules may name.
  private static companyIds(region: Region, company?: Company): string[] {
    const approach = company?.start?.approach;
    return [...approach ? [`${approach.settlement}_approach`] : [], ...this.notice(region, company),
      ...this.workings(region, company), ...StockOpenings.ids(company?.start?.opening),
      ...company ? TownHires.ids(region, RegionPractitioners.home(region, company), company.start?.place) : []];
  }
  // The fact of the woods' deep's second door, its vent's head (RegionUndertown.vent), where it has one; and the room
  // its prize lies in, which the lost sister's life leads to (OR-12835); and the whole of it, with the far room of its
  // first level, a prince's deed (OR-13017).
  private static vented(region: Region, s: Settlement): string[] {
    const vent = RegionUndertown.vent(region, s), heart = RegionUndertown.heart(region, s);
    const far = RegionUndertown.far(region, s);
    return [...vent ? [`${s.id}_wood_top_known`] : [], ...heart ? [heart] : [], ...far ? [`${s.id}_ud_site`, far] : []];
  }
  // The country's manifest (its company's own written apart, with its part: partManifest).
  static manifest(region: Region, taken: Record<string, string> = {}, beyond = false): RegionManifest {
    const roads = RegionGeography.roads(region), ways = roads.map(r => r.way);
    const practitioners = RegionPractitioners.of(region);
    const zones = RegionGeography.atlas(region).zones;
    const ids = ['party', 'region', ...region.settlements.flatMap(s => {
      const has = SettlementWriter.rooms(region, s);
      // The taproom's door, for a life told where work is heard of to know the way in (OR-1689).
      return [s.id, `${s.id}_green`, ...has.taproom ? [`${s.id}_taproom`, `${s.id}_inn_door`] : [],
        ...has.shrine ? [`${s.id}_shrine`] : [],
        ...has.shop ? [`${s.id}_shop`] : [], `${s.id}_innkeeper`, `${s.id}_priest`, `${s.id}_merchant`, `${s.id}_traveller`,
        `${s.id}_country_told`,
        // The deep place under the reference game's woods, for a life's reason to lead to (ReferenceOrigins).
        // And each place of the village and its crypt, for whoever is told of somebody there (TownHires.other).
        ...ReferenceSettlement.is(region, s) ? [...Village.exported(s), ...DeepWrong.exported(region, s), `${s.id}_ud`, `${s.id}_ud_named`,
          `${s.id}_wood_stones`, `${s.id}_wood_stones_known`, `${s.id}_wood_door`, `${s.id}_ud_story`, `${s.id}_ud_bane`,
          // Whether a life has come to ask of the wild (woods.kyrt's `sent`), said by its reason.
          `${s.id}_wood_sent`,
          // Its second door, the vent's head in the woods, where the lost sister went in (OR-7353).
          `${s.id}_wood_top`, ...this.vented(region, s), ...RegionGates.ways(region, s)] : []];
    }),
    ...region.sites.flatMap(w => [w.id, `${w.id}_track`, `${w.id}_named`, `${w.id}_found`]), ...ways,
    ...roads.map(r => r.land),
    ...zones.flatMap(z => [z.id, ...RegionZones.rooms(region, z), ...RegionZones.passages(region, z)]),
    ...RegionGeography.atlas(region).borders.flatMap(b => [RegionBorders.room(b), `${RegionBorders.room(b)}_land`,
      // What is said of an authored country beyond, which the country marks old news once it is seen through.
      ...RegionBorders.remembers(region.beyond?.[b.side])
        ? RegionBorders.words(`${RegionBorders.room(b)}_beyond`, region.beyond?.[b.side]?.after) : []]),
    ...RegionGates.ids(region),
    ...(region.history?.makers ?? []).flatMap(m => [`history_${m.art}`, `history_${m.art}_fate`]),
    ...RegionUndertown.unwritten(region).map(f => f.id),
    ...region.history ? ['history_successors'] : [],
    ...practitioners.map(p => p.id), ...RegionElements.neighbours(region)];
    // A site's land is the wild country it stands in, or its own stretch of open country.
    const lands = region.sites.map(w => [`${w.id}_land`, w.zone ?? `${w.id}_land`]);
    // A ford, a bridge and a pass are where a road can be held; a road through a wood and the edge of wild country
    // are known to all.
    const held = roads.filter(r => r.form && r.form.form !== 'wood').map(r => ['chokepoint', r.way]);
    const known = [...roads.filter(r => r.form?.form === 'wood').map(r => r.way), ...zones.map(z => RegionZones.room(z, 0))]
      .map(id => ['landmark', id]);
    const commitments = [['terrain', 'region', region.terrain], ...ways.map(w => ['onRoad', w]), ...held, ...known,
      ...region.settlements.map(s => ['keeper', `${s.id}_innkeeper`, `${s.id}_green`]),
      ...practitioners.flatMap(p => [['practises', p.id, p.craft], ['dwells', p.id, p.at], ...p.written ? [['written', p.id]] : []]),
      ...ReferenceSettlement.quiet(region),
      ...region.sites.map(w => ['siteKind', w.id, w.kind]), ...Object.entries(taken).map(([w, by]) => ['taken', w, by]),
      // The Empire's posting-house is no band's hold: a kit may not take it, as no scenario may.
      ...region.sites.filter(w => w.work?.imperial && !taken[w.id]).map(w => ['taken', w.id, 'empire'])];
    return { version: 1, source: [], rules: RegionWriter.rules, globals: ['party'],
      canon: this.canon(region), ...beyond ? { imports: ['party'], roles: { party: { type: 'group' } } } : {},
      exports: Object.fromEntries([...ids.map(id => [id, id]), ...lands]), assembly: { commitments },
      chart: RegionChart.of(region, roads) };
  }
}
