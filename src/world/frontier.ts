import { BuriedMints } from './deep/buried-mints';
import { HexBoundary } from '../hex-boundary';
import type { Campaign } from '../campaign/campaign';
import type { BundleSource } from '../campaign/bundle-source';
import { OverlayBundleSource } from '../campaign/overlay-bundle-source';
import { Borders, type Side } from './land/borders';
import { Career } from './career';
import { RegionStructures } from './region-structures';
import { WorldAssembler } from './world-assembler';
import { Turns } from './turns';
import { ModuleBundle, type BundleRequest } from '../campaign/module-bundle';
import type { Stop } from '../campaign/pending-placements';
import { AwaitedStagings } from '../campaign/awaited-stagings';
import { WorldGrid } from './world-grid';
import { WorldShape } from './world-shape';
import { RegionWriter, type Region } from './region-writer';
import { Countries, type Country } from './countries';
import { CountryWord } from './country-word';
import { Provinces } from './provinces';
import { FirstFolk } from './first-folk';
import { CityResidents } from './city-residents';
import { Renewal } from './renewal';
import { Sittings } from '../paintings/sittings';
import type { DeemValue } from 'deem';
import { EntityIndex, ModuleWriter } from 'kyr-lang';
import { KyrTemplates } from './kyr-template';
import { AdventureHeads } from './adventure-heads';
import march from '../../data/generation/wild/march.kyrt' with { type: 'text' };

// A generated world goes on past the edges of the region a company starts in. Each region's roads run out to a
// march-stone on every side; the first time a company stands at one, the country beyond is drawn (from the world's
// seed and where it lies, so it is always the same country) and installed, with the road across the march between.
// A region reached first from another side has its own march-stone on this side already: only the road is new.
export class Frontier {
  static readonly march = KyrTemplates.parse(march);
  // Under the oracle (test/small/install-batched), each of a crossing's modules projected and settled as it comes, as
  // before they were joined as one batch: the world after either the same.
  static oneByOne = false;
  // made: what the world was drawn with (its terrain, if one was asked for), to draw what it held back the same way.
  constructor(private readonly seed: string, private readonly base: BundleSource,
    private readonly made: { region?: Record<string, DeemValue> } = {}) {}
  // Whether standing where it stands, the company is about to have a country beyond drawn (which takes a while).
  drawing(campaign: Campaign): boolean {
    const at = /^(.+)__edge_(north|east|south|west)$/.exec(campaign.world.one('at', 'party') ?? '');
    const here = at && WorldGrid.at(at[1]!);
    if (!at || !here) { return false; }
    const rid = WorldGrid.id(...WorldGrid.next(here, at[2] as Side));
    return !new Set(campaign.installed).has(rid) && !this.closed(campaign, rid, at[2] as Side);
  }
  // Whether the road goes no further than the march-stone: the country beyond is an authored one, entered from
  // another side, and not there yet as something else (a world kept from before it was planned there); or it is a
  // great sea (see WorldShape), and the march-stone is its shore, crossed by ship and not on foot.
  private closed(campaign: Campaign, rid: string, side: Side): boolean {
    const cell = WorldGrid.at(rid);
    if (cell && WorldShape.sea(...cell)) { return true; }
    const planned = new Set(campaign.installed).has(rid) ? this.holds(campaign, rid)
      : Countries.plan(this.seed, this.first(campaign)).get(rid);
    return !!planned && planned.side !== side;
  }
  // What kind of country the world's first is, which with the seed decides where its authored countries lie.
  private first(campaign: Campaign): string {
    return campaign.world.one('terrain', `${RegionWriter.id}__region`)?.replace(/^.*__/, '') ?? '';
  }
  // After each command: the country beyond the march-stone the company stands at, if it is not there yet, and the
  // road to it. The region newly drawn, if one was.
  // And first, what the world held back that the company now stands near (see PendingPlacements).
  // And last, the stories what has happened brings in (AwaitedStagings).
  async expand(campaign: Campaign): Promise<{ region?: Region; rid: string } | undefined> {
    const beyond = await this.widened(campaign);
    await AwaitedStagings.begin(campaign, this.base);
    return beyond;
  }
  private async widened(campaign: Campaign): Promise<{ region?: Region; rid: string } | undefined> {
    await ModuleBundle.pending.nearing(campaign, this.base);
    await this.renew(campaign);
    await BuriedMints.open(campaign, this.base, this.seed);
    const gate = Frontier.gate(campaign.world.one('at', 'party') ?? '');
    if (gate) { await this.province(campaign, gate); return undefined; }
    const at = /^(.+)__edge_(north|east|south|west)$/.exec(campaign.world.one('at', 'party') ?? '');
    const here = at && WorldGrid.at(at[1]!);
    if (!at || !here) { return undefined; }
    const side = at[2] as Side, [x, y] = WorldGrid.next(here, side), rid = WorldGrid.id(x, y);
    const link = `link${[at[1]!, rid].sort().join('')}`, installed = new Set(campaign.installed);
    if (installed.has(link)) { return undefined; }
    // An authored country is reached by its own road in, and by no other.
    if (this.closed(campaign, rid, side)) { return undefined; }
    let region: Region | undefined, country = this.holds(campaign, rid);
    if (!installed.has(rid)) {
      country = this.fits(campaign, at[1]!, side);
      if (country) {
        // What the country below says of it, which it marks old news when it is seen through (optional to it).
        const said = `${at[1]!}.edge_${side}_beyond`, word = await CountryWord.given(this.base, country, said);
        await campaign.install({ id: rid, bundle: this.base.resolve(`data/adventures/${country.bundle}`),
          imports: { party: `${RegionWriter.id}.party`, ...word, ...await this.herald(campaign, country) }, chapter: true },
        this.base, false, Frontier.oneByOne);
        if (!word.word) { await this.worded(campaign, country, rid, said); }
      } else {
        // Each of its modules is checked as it is compiled; the joined whole is checked once, with the road in, as a
        // campaign is assembled (Campaign.assemble). What it reads of the first country that the world holds back is
        // taken up first (see PendingPlacements).
        const beyond = await this.drawn(campaign, x, y);
        for (const request of await this.apart(campaign, beyond, [...beyond.names, ...campaign.names])) {
          await ModuleBundle.pending.before(campaign, request, this.base);
          await campaign.install(request, beyond.source, false, Frontier.oneByOne);
        }
        region = beyond.region;
      }
    }
    // The road in last, as one batch with the country's modules: everyone's creature facts projected, the world's rules
    // settled and the whole checked once, with it (OR-5060: each of the country's modules had projected and settled
    // the world as it came, eight times over).
    const files = this.road(link), there = country ? country.entry : `edge_${Borders.opposite[side]}`;
    await campaign.install({ id: link, bundle: `${link}/module.json`, imports: {
      here: `${at[1]!}.edge_${side}`, there: `${rid}.${there}` } },
    new OverlayBundleSource(this.base, files));
    return { rid, ...region ? { region } : {} };
  }
  // What the world holds back that the company now stands within reach of, to take up between frames (see
  // PendingPlacements.due), and those taken up.
  due(campaign: Campaign, toward: readonly string[] = []): string[] {
    return ModuleBundle.pending.due(campaign, toward);
  }
  takeUp(campaign: Campaign, ids: readonly string[], stop?: Stop) {
    return ModuleBundle.pending.takeUp(campaign, ids, this.base, stop);
  }
  // The province a place is a way into: its gate on the country's land, or its way within the first town's own hex
  // (Provinces.way, OR-8125).
  private static readonly gates = [Provinces.room('(\\w+)'), Provinces.way('(\\w+)')]
    .map(id => new RegExp(`^${RegionWriter.id}__${id}$`));
  static gate(place: string): string | undefined {
    for (const r of this.gates) { const m = r.exec(place); if (m) { return m[1]; } }
    return undefined;
  }
  // A province of the first country (see Provinces), the first time a company stands at a way into it: the adventure
  // installed within the country, not as a country of its own; and the road on from the way the company stands at to
  // where its own places begin, that way's alone, the first time it stands there (OR-9542: joined to its gate on the
  // land and its way within the hex at once, the adventure showed two ways out, one across the country by a row of
  // the four, and the gold went back and forth between them).
  private async province(campaign: Campaign, id: string) {
    const country = Countries.provinces.find(c => c.id === id), install = Provinces.install(id);
    if (!country) { return; }
    if (!campaign.installed.includes(install)) {
      await this.author(campaign, country, install);
    }
    await this.roadOn(campaign, country, install);
    // And what other adventures are set in its city, in a world saved before they were (see CityResidents).
    await CityResidents.install(campaign, this.base, id, install);
  }
  // The adventure itself: whole, or its whole joined to its head, where the world was drawn with its head
  // (AdventureHeads).
  private async author(campaign: Campaign, country: Country, install: string) {
    const said = `${RegionWriter.id}.${Provinces.room(country.id)}_beyond`;
    const word = await CountryWord.given(this.base, country, said);
    const request: BundleRequest = { id: install, bundle: this.base.resolve(`data/adventures/${country.bundle}`),
      imports: { party: `${RegionWriter.id}.party`, ...word, ...await this.herald(campaign, country) }, chapter: true,
      within: `${RegionWriter.id}__region` };
    await campaign.install(AdventureHeads.headOnly(campaign.installations, install) ? AdventureHeads.whole(request)
      : request, this.base, false, Frontier.oneByOne);
    if (!word.word) { await this.worded(campaign, country, install, said); }
  }
  private worded(campaign: Campaign, country: Country, id: string, said: string): Promise<void> {
    return CountryWord.install(campaign, this.base, country, { id, said, oneByOne: Frontier.oneByOne });
  }
  // The road on from the way in the company stands at, once: its gate on the land (link<install>), or its way within
  // the hex (link<install>way). Once both are joined, the road from the gate goes one way, in: from the entry the way
  // out is the one within the first town's hex, and the gate, in another hex, is the map's (OR-9582: a life that had
  // used both saw the way out to the gate as a row of the four).
  private async roadOn(campaign: Campaign, country: Country, install: string) {
    const here = campaign.world.one('at', 'party') ?? '', id = country.id;
    const gate = { link: `link${install}`, room: Provinces.room(id) }, within = { link: `link${install}way`, room: Provinces.way(id) };
    const way = [gate, within].find(w => here === `${RegionWriter.id}__${w.room}`);
    if (!way || campaign.installed.includes(way.link)) { return; }
    const other = way === gate ? within : gate, both = campaign.installed.includes(other.link);
    // The gate is on the land. Once the local way opens, the province's own places share the
    // way's hex. Leaving the gate's cell on the chart sends the gold back down the track (OR-9542).
    const place = way === within && campaign.installations.find(i => i.id === install)?.exports.region;
    const cell = place ? HexBoundary.cell(campaign.module, here) : undefined;
    const anchor = place && cell !== undefined ? { land: `${RegionWriter.id}__region`, place, cell } : undefined;
    const entry = campaign.installations.find(i => i.id === install)?.exports[country.entry];
    const first = entry && FirstFolk.of(campaign, install, entry);
    await campaign.install({ id: way.link, ...anchor ? { anchor } : {}, bundle: `${way.link}/module.json`, imports: {
      here: `${RegionWriter.id}.${way.room}`, there: `${install}.${country.entry}` }, ...first ? { filled: { first } } : {} },
    new OverlayBundleSource(this.base, this.road(way.link, { name: `the road on into ${country.name}`, time: '1 hour',
      ...both && way === gate ? { way: ' one way' } : {}, ...first ? { onward: country.name } : {} })));
    if (both && way === within) { this.inward(campaign, gate.link, `${RegionWriter.id}__${gate.room}`, `${install}__${country.entry}`); }
  }
  // The road from a gate joined before, made one way in: its way back out from the entry let go.
  private inward(campaign: Campaign, link: string, gate: string, entry: string) {
    const out = ModuleWriter.call('connects', `${link}__march`, entry, gate);
    if (campaign.world.related('connects').some(r => r.args.join() === out.args.join())) {
      campaign.commitWorld(campaign.world.apply([{ kind: 'retract', call: out }]));
    }
  }
  // What the first country's towns have going on next, begun as it falls due (see Renewal); one the country has none
  // for is not looked for again.
  private readonly none = new Set<number>();
  private async renew(campaign: Campaign) {
    const installed = new Set(campaign.installed);
    for (let n = 1; n <= Renewal.due(campaign.readout.elapsed, Renewal.ended(campaign)); n++) {
      if (installed.has(Renewal.id(n)) || this.none.has(n)) { continue; }
      const name = campaign.module.entities.find(e => e.id === `${RegionWriter.id}__region`)?.name;
      const held = await Renewal.draw(this.seed, this.base, { ...this.made, ...name ? { name } : {} }, n);
      if (!held) { this.none.add(n); }
      for (const request of await this.apart(campaign, held, campaign.names)) {
        await ModuleBundle.pending.before(campaign, request, this.base);
        await campaign.install(request, held!.source, false, true);
      }
    }
  }
  // The countries beyond the march-stones a step from where the company stands, drawn and parsed ahead of its getting
  // to one (drawing one takes seconds), while the player reads; drawing it then finds it so. Nothing is installed: a
  // country the company never goes to is never in its world, nor are its kinds in the catalogs (ModuleBundle.prepare).
  // And what the world holds back within reach of the company, likewise (see PendingPlacements).
  // toward: where a journey is bound, or the map has been asked the way to: a march-stone among them is prepared
  // too, however far off, so that a journey set out for one (one command, no frame between its legs) finds the
  // country beyond it drawn (OR-5060: the crossing at the end of kite's journey to its southern march-stone had drawn
  // it then, 0.75 s, with its modules parsed).
  // left: whether the game has been left meanwhile: the rest is then given up at its next step.
  async prepare(campaign: Campaign, toward: readonly (string | undefined)[] = [], left?: () => boolean):
    Promise<void> {
    await ModuleBundle.pending.prepare(campaign, this.base, left);
    await AwaitedStagings.prepare(campaign, this.base, left);
    const world = campaign.world, here = world.one('at', 'party');
    const near = here ? world.relatedTo('connects', here).map(w => w.args[2]) : [];
    for (const edge of new Set([...near, ...toward])) {
      if (edge && !left?.()) { await this.beyond(campaign, edge, left); }
    }
  }
  // The country beyond one march-stone, drawn and parsed (see prepare), where it is one and not in the world yet; or
  // the adventure of a province whose way in it is, parsed, where it is not installed yet (OR-5060: the gate of
  // Calamy, the map asked the way there, had parsed its adventure as the company came, 0.6 s).
  private async beyond(campaign: Campaign, edge: string, left?: () => boolean): Promise<void> {
    const gate = Frontier.gate(edge);
    const province = gate && Countries.provinces.find(c => c.id === gate);
    if (province) {
      // A way within the first town's hex only once its track is known (OR-8125): a dozen leave the wild's open places,
      // hidden, and each parsed ahead as the company stood there had taken seconds a frame.
      const hidden = edge.endsWith(Provinces.way(province.id))
        && !campaign.world.test({ kind: 'call', name: 'knows', args: ['party', `${edge}_known`] });
      const install = Provinces.install(province.id);
      const whole = campaign.installed.includes(install);
      if (!hidden && !whole) {
        await ModuleBundle.prepare(campaign.vocabulary, this.base.resolve(`data/adventures/${province.bundle}`),
          this.base, left);
      }
      return;
    }
    const at = /^(.+)__edge_(north|east|south|west)$/.exec(edge), from = at && WorldGrid.at(at[1]!);
    if (!at || !from) { return; }
    const side = at[2] as Side, [x, y] = WorldGrid.next(from, side), rid = WorldGrid.id(x, y);
    const installed = new Set(campaign.installed);
    if (installed.has(rid) || installed.has(`link${[at[1]!, rid].sort().join('')}`)
      || this.closed(campaign, rid, side)) { return; }
    const country = this.fits(campaign, at[1]!, side);
    if (country) {
      await ModuleBundle.prepare(campaign.vocabulary, this.base.resolve(`data/adventures/${country.bundle}`), this.base,
        left);
      return;
    }
    // Drawn ahead, it gives the loop its turns, so that no press waits behind the whole of it (OR-8500).
    const drawn = await this.drawn(campaign, x, y, new Turns(undefined, left));
    for (const r of drawn.requests) { await ModuleBundle.prepare(campaign.vocabulary, r.bundle, drawn.source, left); }
  }
  // The country drawn beyond a march, from all it is drawn from now: drawn once, if it was drawn ahead from the same.
  // Kept while it is being drawn, too: a crossing made while the country was still being drawn ahead waits for that
  // drawing, and does not draw it again beside it (the architecture review's A24).
  private readonly ahead = new Map<string, ReturnType<typeof WorldAssembler.beyond>>();
  // turns: given where it is drawn ahead, and kept then. One given up, its game left, is drawn again by a crossing
  // that had waited for it.
  private async drawn(campaign: Campaign, x: number, y: number, turns?: Turns) {
    const installed = new Set(campaign.installed), exclude = await Frontier.placed(this.base, Frontier.held(campaign));
    const at = { x, y, calendar: campaign.readout.calendar, exclude,
      named: this.named(campaign, [x, y]), taken: this.works(campaign), held: Sittings.held(campaign),
      first: this.first(campaign) };
    const key = JSON.stringify(at);
    const draw = WorldAssembler.beyond.bind(WorldAssembler, this.seed, this.base, at, turns);
    const kept = this.ahead.get(key), drawing = kept && !turns ? kept.catch(draw) : kept ?? draw();
    if (turns && !kept) {
      this.ahead.set(key, drawing);
      drawing.catch(() => { if (this.ahead.get(key) === drawing) { this.ahead.delete(key); } });
    }
    try { return this.career(await drawing, installed, at); } finally { if (!turns) { this.ahead.clear(); } }
  }
  // What is drawn for the world later, its stories drawn apart in the order they were drawn, from the names among
  // (the world's, and a country's own people's) and those cast before them (see StoryCasts, OR-418).
  private async apart(campaign: Campaign, drawn: { requests: BundleRequest[]; source: BundleSource } | undefined,
    among: readonly string[]): Promise<BundleRequest[]> {
    const requests = [...drawn?.requests ?? []];
    await ModuleBundle.drawApart(requests, { seed: this.seed, source: drawn?.source ?? this.base,
      now: campaign.readout.elapsed, among });
    return requests;
  }
  // The hunter's career, where the world holds its commission (a world kept from before draws as it did): the dragon
  // in its own country, the warden in the city's (see Career), beside what the country was drawn with.
  private career(drawn: Awaited<ReturnType<typeof WorldAssembler.beyond>>, installed: Set<string>,
    at: { x: number; y: number; first: string }): typeof drawn {
    if (!installed.has(Career.id)) { return drawn; }
    const rid = WorldGrid.id(at.x, at.y), files: Record<string, string> = {};
    const more = Career.beyond(this.seed, drawn.region, { ...at, rid, root: `career-${rid}`, files });
    if (!more.length) { return drawn; }
    return { ...drawn, requests: [...drawn.requests, ...more], source: new OverlayBundleSource(drawn.source, files) };
  }
  // What the country's herald, if the world placed one in the first region, tells it: each export the country reads,
  // bound to its import of the same name (the company joined the players on the green). A herald the world never
  // placed (a world kept from before) binds nothing, and the country is entered as from the road.
  private async herald(campaign: Campaign, country: Country): Promise<Record<string, string>> {
    if (!country.herald) { return {}; }
    const path = this.base.resolve(`data/scenarios/${country.herald.scenario}`);
    const manifest = JSON.parse(await this.base.read(path)) as { modules: { id: string }[] };
    const id = manifest.modules[0]!.id.replace(/[^A-Za-z0-9]/g, '');
    await ModuleBundle.pending.needed(campaign, [id], this.base);
    if (!campaign.installed.includes(id)) { return {}; }
    return Object.fromEntries(country.herald.exports.map(name => [name, `${id}.${name}`]));
  }
  // The world's entities by id, indexed once for its entity list (each had been scanned whole for every country the
  // world plans, for every side of every march looked at: still-1201).
  private byId(campaign: Campaign) { return EntityIndex.of(campaign.module.entities).byId; }
  // The authored country a region already installed is, if it is one.
  private holds(campaign: Campaign, rid: string): Country | undefined {
    const byId = this.byId(campaign);
    return Countries.list.find(c => byId.has(`${rid}__${c.marker}`));
  }
  // The authored country beyond this march, if the world's plan puts one there (Countries.plan), entered from here,
  // and it is not in the world already. Only where the folk of the country told of it: a world kept before a country
  // drawn later could lead into one has its stones naming the countries drawn there, and keeps them (the independent
  // review's E2: a stone that named one country and led into another).
  private fits(campaign: Campaign, here: string, side: Side): Country | undefined {
    const at = WorldGrid.at(here);
    if (!at || !this.byId(campaign).has(`${here}__edge_${side}_beyond`)) { return undefined; }
    const c = Countries.plan(this.seed, this.first(campaign)).get(WorldGrid.id(...WorldGrid.next(at, side)));
    return c && c.side === side && !campaign.module.entities.some(e => e.id.endsWith(`__${c.marker}`)) ? c : undefined;
  }
  // Whether a campaign is a generated world (its manifest is one the assembler wrote), which can go on past its edges.
  static generated(scenario: string): boolean { return /(^|\/)world-[^/]*\.campaign\.json$/.test(scenario); }
  // The road across the march between two regions' march-stones; or on from a province's way in into it: the
  // author's, in data/generation/wild/march.kyrt.
  private road(id: string, as: { name: string; time: string; way?: string; onward?: string }
  = { name: 'the road across the march', time: '2 hours' }): Record<string, string> {
    const values = { id, title: as.name.replace(/^the /, 'The '), way: '', ...as }, place = { type: 'place' };
    return { [`${id}/module.json`]: JSON.stringify({ version: 1, source: 'link.kyr', rules: ['world'],
      imports: ['here', 'there', ...as.onward ? ['first'] : []], ...as.onward ? { globals: ['party'] } : {},
      roles: { here: place, there: place, ...as.onward ? { first: place } : {} } }),
    [`${id}/link.kyr`]: KyrTemplates.fill(KyrTemplates.met(Frontier.march, 'road', values), values).join('\n') };
  }
  // The scenarios the world's first country places, which a country beyond does not repeat: decided as the world was
  // drawn, never by which countries beyond the company came to first (OR-1745: a country beyond had left out what the
  // countries installed before it held, so two lives of one seed that crossed the marches in another order found
  // other stories beyond them). The countries beyond are each drawn from what the first leaves, by where they lie and
  // the world's seed alone; one may hold a story another beyond holds too.
  static async placed(base: BundleSource, held: Iterable<string>): Promise<string[]> {
    const library = [...await WorldAssembler.library(base, 'data/scenarios/library.json'), ...await RegionStructures.all(base)];
    const own = new Set([...held].filter(id => !/^x(m?\d+)y(m?\d+)/.test(id)).map(id => id.replace(/\d+$/, '')));
    return library.filter(e => e.manifest.modules.some(m => own.has(m.id.replace(/[^A-Za-z0-9]/g, ''))))
      .map(e => e.manifest.id);
  }
  // What the world holds by its drawing: its installations, and what it holds back until it is neared.
  static held(campaign: Campaign): string[] {
    return [...campaign.installations.map(m => m.id),
      ...ModuleBundle.pending.held(campaign).flatMap(p => p.requests.map(r => r.id))];
  }
  // What the works already drawn anywhere in the world are called (b2's eastern country had a second Caelumspir).
  private works(campaign: Campaign): string[] {
    return campaign.module.entities.filter(e => /__w\d+$/.test(e.id)).map(e => e.name);
  }
  // What the regions already drawn around a place in the world are really called, and what country they are.
  private named(campaign: Campaign, at: [number, number]): Region['beyond'] {
    const world = campaign.world, installed = new Set(campaign.installed);
    return Object.fromEntries(Borders.sides.flatMap(side => {
      const rid = WorldGrid.id(...WorldGrid.next(at, side)), entity = `${rid}__region`;
      const name = this.byId(campaign).get(entity)?.name;
      const terrain = world.one('terrain', entity)?.replace(/^.*__/, ''), held = this.holds(campaign, rid);
      const way = held && `${WorldGrid.id(...WorldGrid.next(WorldGrid.next(at, side), Borders.opposite[held.side]))}__region`;
      if (held) { return [[side, { name: held.name, terrain: held.terrain, closed: true,
        way: way ? this.byId(campaign).get(way)?.name : undefined }]]; }
      return installed.has(rid) && name && terrain ? [[side, { name, terrain }]] : [];
    }));
  }
}
