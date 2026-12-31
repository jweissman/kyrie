import { PresentationResources } from '../ports/presentation-resources';
import { Spatial, EntityIndex, WorldMemo, ObservationText, type Entity, type LandChart, type World } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';
import { WaysInto } from './ways-into';
import { ActionTime } from '../time';
import { Ways, type WayInfo } from '../process';
import { KnownCountry } from './known-country';
import { LandModel, type Surveys, type Walked } from './land-model';
import type { Chart, RegionChart } from './screen-types';
import { ChartHere, type Standing } from './chart-here';
import { RoomsPlan } from './rooms-plan';
import { PresenterNode } from './presenter-graph';

type WaysAt = { actor: string; dark?: boolean };
type KnownAt = WaysAt & { sorted: string[]; roam: boolean; home?: string };
type PartAt = { actor: string; part: 'rooms' | 'region'; stands: Standing; visited: Set<string> };

// Maps from canonical geography at two scales. Local: the rooms of the settlement, wilderness or site the company is
// in, with stubs for ways that lead elsewhere. Region: those areas and the known routes between them, with travel
// times. Only what the company has seen, or knows from a map (wayfinding), is drawn.
export class ChartModel {
  static readonly areaKinds = ['settlement', 'wilderness', 'site'];
  static readonly regional = ['way_road', 'way_path', 'way_track', 'way_causeway', 'way_bridge', 'way_ford', 'way_ferry'];
  constructor(private world: World, private actor: string, private entities: Map<string, Entity>) {}
  // What the company knows of the country, through the knowledge door (OR-741): never read of the world here.
  private get country(): KnownCountry { return KnownCountry.of(this.world, this.actor); }
  area(id: string): Entity | undefined {
    return Spatial.ancestry(this.entities, id).find(e => ChartModel.areaKinds.includes(e.space!.kind));
  }
  // What the local chart draws: the level of a site the company is on (each with a plan of its own), else its area.
  floor(id: string): Entity | undefined {
    const line = Spatial.ancestry(this.entities, id), area = this.area(id);
    const level = line.find(e => e.space!.kind === 'level');
    return level && (!area || line.indexOf(level) < line.indexOf(area)) ? level : area;
  }
  // On the region chart a site in open country is part of that country, not an area of its own.
  private regionalArea(id: string): Entity | undefined {
    return Spatial.ancestry(this.entities, id).findLast(e => ChartModel.areaKinds.includes(e.space!.kind));
  }
  // The roads of a country, which its folk know and anyone in it can follow: roads, and the bridges, fords, ferries
  // and causeways they cross by. A track or a path into wild country is known only once walked, or told of.
  static readonly roads = ['way_road', 'way_causeway', 'way_bridge', 'way_ford', 'way_ferry'];
  // The ways the company has walked from, the ways it has been told of, the country's roads, and with wayfinding every
  // road and path of the country.
  // roam: for planning a journey toward a place seen, the whole open country, walked or not (the map's land is never
  // made known by it: see LandModel).
  // stands: where the asker has read them, the country the company stands in, whose open country it may go across (see
  // across), and whether it is in the dark there, as the ways tell what bars them (see Ways).
  // Read here where the asker has not, before the ways are read, so that the chart's and every other asker's are one.
  ways(visited: Set<string>, roam = false,
    stands: { home?: string; dark?: boolean } = { home: this.home(), dark: Ways.dark(this.world, this.actor) }):
    WayInfo[] {
    const { home, dark } = stands;
    // Read once for a state of the world, whoever asks: the routes (Itineraries.graph) and the plan (build) had each
    // read them for every page (Mission 21's validation profile).
    // What they read is noted wherever they are asked again (see WorldMemo).
    // Read in the order of the key, whoever asks first: read in the asker's order, the chart drew the ways and the
    // stubs beyond them in the order of whoever had asked first in that world (OR-862).
    const sorted = [...visited].sort(), key = `${this.actor}|${roam}|${home ?? ''}|${dark ?? ''}|${sorted.join(',')}`;
    if (this.entities === ObservationText.presented(this.world)) {
      return ChartModel.known.of(this.world, { actor: this.actor, sorted, roam, home, dark });
    }
    return ChartModel.read.of(this.world, key, () => this.read(new Set(sorted), { roam, home, dark }));
  }
  // And kept from one world to the next of its line while nothing they read has been written, where they are named as
  // the world presents its things: an act that moves no one had read every known way of the country again, for the
  // chart's plan and the journeys' graph alike (perf2, 29 November). Nodes of the presenter graph (OR-8596): the known
  // ways keyed by where the company has been (the region's chart and the journeys ask with two sets of places, the
  // journeys' with a town's streets, and one part kept for both had been read again by each in turn), made of a node
  // for each part of them, so that what one part reads written (a thing learnt: the ways told) works that part out
  // again, and the whole holds where it comes out the same (early cutoff).
  private static readonly known = new PresenterNode('known ways', { read: ChartModel.knownWays, joins: true });
  private static readonly placeWays = new PresenterNode('ways from', { read: ChartModel.waysFrom, joins: true }, 1024);
  private static readonly toldOf = new PresenterNode('ways told', { read: ChartModel.waysTold, joins: true });
  private static readonly ofKind = new PresenterNode('ways by kind', { read: ChartModel.waysOfKind, joins: true });
  private static readonly acrossOf = new PresenterNode('ways across', { read: ChartModel.waysAcross, joins: true });
  private static knownWays(this: void, world: World, at: KnownAt): WayInfo[] {
    return ChartModel.at(world, at).graphed(at.sorted, at);
  }
  private static waysFrom(this: void, world: World, at: WaysAt & { from: string }): readonly WayInfo[] {
    return ChartModel.passages(world, at).ways(at.from);
  }
  private static waysTold(this: void, world: World, at: WaysAt & { sorted: string[] }): WayInfo[] {
    return ChartModel.at(world, at).toldWays(ChartModel.passages(world, at), new Set(at.sorted));
  }
  private static waysOfKind(this: void, world: World, at: WaysAt & { regional: boolean }): WayInfo[] {
    const kinds = at.regional ? ChartModel.regional : ChartModel.roads;
    return ChartModel.at(world, at).kind(ChartModel.passages(world, at), kinds);
  }
  private static waysAcross(this: void, world: World, at: KnownAt): WayInfo[] {
    return ChartModel.at(world, at).across(ChartModel.passages(world, at), new Set(at.sorted), at);
  }
  private static at(world: World, at: WaysAt): ChartModel {
    return new ChartModel(world, at.actor, ObservationText.presented(world));
  }
  private static passages(world: World, at: WaysAt): Ways {
    return new Ways(world, at.actor, ObservationText.presented(world), at.dark);
  }
  // The known ways (as read, below), each part asked of its node, and each by the places it turns on alone: the ways
  // told by those under the ground the company has been (see toldWays), the ways across the open country by the
  // stretches of it it has been (see across). Keyed by every place been, both were worked out again at every step.
  private graphed(sorted: string[], at: KnownAt): WayInfo[] {
    const { world, actor } = this, by = { actor, ...at.dark === undefined ? {} : { dark: at.dark } };
    const under = sorted.filter(p => this.entities.get(p)?.space?.shelter === 'underground');
    const seen = [...sorted.flatMap(from => ChartModel.placeWays.of(world, { ...by, from })),
      ...ChartModel.toldOf.of(world, { ...by, sorted: under }),
      ...ChartModel.ofKind.of(world, { ...by, regional: false }),
      ...ChartModel.acrossOf.of(world, { ...at, sorted: sorted.filter(p => LandModel.tract.test(p)) })];
    return ChartModel.wayfinding.of(world, actor) ? [...seen, ...ChartModel.ofKind.of(world, { ...by, regional: true })]
      : seen;
  }
  // Whether the company finds its way by the country's every road and path (KnownCountry), a node of its own: the known
  // ways read nothing of the world themselves, only their parts (what the company knows had been written by most acts).
  private static readonly wayfinding = new PresenterNode('wayfinding', { read: ChartModel.findsWay, joins: true });
  private static findsWay(this: void, world: World, actor: string): boolean {
    return KnownCountry.of(world, actor).wayfinding;
  }
  private home(): string | undefined { return this.regionOf(this.world.one('at', this.actor)); }
  private static readonly read = new WorldMemo<WayInfo[]>();
  private read(visited: Set<string>, at: { roam: boolean; home?: string; dark?: boolean }): WayInfo[] {
    const model = new Ways(this.world, this.actor, this.entities, at.dark);
    const seen = [...[...visited].flatMap(from => model.ways(from)), ...this.toldWays(model, visited),
      ...this.kind(model, ChartModel.roads), ...this.across(model, visited, at)];
    if (!this.country.wayfinding) { return seen; }
    return [...seen, ...this.kind(model, ChartModel.regional)];
  }
  // The ways told: a track hidden until its way is known, once someone has told it; the ways a fact tells, landmark
  // by landmark (leadsVia); and the ways into a place the company has been told of, from where its own track starts,
  // and into the wild country it is said to lie in, as far as its edge. Before, a starting town told of seventeen
  // things, and only the two march-stones could be set out for (M16).
  // Not from under the ground where the company has not been: a crawl from a cave beside a town into a barrow told of
  // is no way the company knows of, and the journey had gone by it (AR-21's one way-finder, test/small/one-way-finder).
  // But for the ways a fact tells: told of the bone-house and the vault past it, a company knows them from the church.
  private toldWays(model: Ways, visited: Set<string>): WayInfo[] {
    const w = this.world, directions = new Set(this.directions());
    const passages = new Set([...directions,
      ...this.country.told.flatMap(place => Spatial
        .ancestry(this.entities, place).filter(e => e.id === place || e.space?.kind === 'wilderness')
        .flatMap(e => this.into(e.id))), ...this.below(visited)]);
    return w.related('connects').filter(c => passages.has(c.args[0]!) && (directions.has(c.args[0]!)
      || visited.has(c.args[1]!) || this.entities.get(c.args[1]!)?.space?.shelter !== 'underground'))
      .flatMap(c => model.ways(c.args[1]!).filter(x => x.passage === c.args[0] && x.to === c.args[2]));
  }
  // Across the open country the company knows (see LandModel.explored): the ways between any two stretches of it it
  // has seen, walked or not, so that a place seen from high ground can be set out toward over the land between.
  private across(model: Ways, visited: Set<string>, at: { roam: boolean; home?: string }): WayInfo[] {
    const { roam, home } = at;
    const chart = home ? PresentationResources.readings().chart(this.world.module, home) : undefined;
    const prefix = chart && Object.keys(chart.places).find(id => LandModel.tract.test(id))?.replace(/\d+$/, '');
    if (!chart || !prefix) { return []; }
    const known = roam ? Object.values(chart.places)
      : this.lands(chart).explored(visited, this.surveys());
    const tracts = new Set([...known].map(c => `${prefix}${c}`));
    // Planning toward a place, from each stretch into whatever stands on it too (a town, a site, a march-stone, onto
    // the road across it): a journey across the country had no way off it into the place it set out for, and went by
    // the roads round (the owner, 16 November: OR-35).
    return [...[...tracts].filter(t => !visited.has(t) && this.entities.has(t))
      .flatMap(t => model.ways(t).filter(w => tracts.has(w.to) || (roam && this.overland(w)))),
    ...roam ? this.out(model, tracts) : []];
  }
  // The land of the country the company stands in, and the cells of it it knows (see LandModel.known): what a journey
  // across it plans over as known, and the rest as it is reckoned (see Overland).
  land(visited: Set<string>): { chart: LandChart; known: Set<number> } | undefined {
    const home = this.regionOf(this.world.one('at', this.actor));
    const chart = home ? PresentationResources.readings().chart(this.world.module, home) : undefined;
    return chart && { chart, known: this.lands(chart)
      .known({ visited, sighted: this.sighted(), surveys: this.surveys(), walked: this.walked(visited) }) };
  }
  // From wherever stands on the open country (a town's green, a site, a road), the way out into the stretch it stands
  // in, walked or not: the road into a town, or a shop in it, is joined to the country about it by the town (from the
  // road in, every hex had said "You know no way on": the navigation review).
  private out(model: Ways, tracts: Set<string>): WayInfo[] {
    const out = Ways.overland(this.world).filter(c => tracts.has(c.to) && !tracts.has(c.from));
    const passages = new Set(out.map(c => c.passage));
    return [...new Set(out.map(c => c.from))].flatMap(from => model.ways(from)
      .filter(x => passages.has(x.passage) && tracts.has(x.to)));
  }
  // The ways into a place from outside it.
  // The way down into a place under the ground an aim names, not walked to, from the place above it its way down
  // starts from (OR-1991: an aim toward a stair under fallen stones had gilded nothing from the town, the slot between
  // the stones being no way the company knew): the company can go to that place by the ways it knows, and down.
  private below(visited: Set<string>): string[] {
    return [...this.country.aimed()].filter(p => !visited.has(p)
      && this.entities.get(p)?.space?.shelter === 'underground').flatMap(p => [...this.into(p)]);
  }
  private into(place: string): readonly string[] {
    return WaysInto.of(this.connects(), EntityIndex.of(this.world.module.entities), place);
  }
  private inside(id: string, place: string): boolean {
    return id === place || Spatial.ancestry(this.entities, id).some(e => e.id === place);
  }
  private kind(model: Ways, kinds: string[]): WayInfo[] {
    const w = this.world;
    return w.related('passageKind').filter(r => kinds.includes(r.args[1]!))
      .flatMap(r => w.related('connects', r.args[0]!))
      .flatMap(c => model.ways(c.args[1]!).filter(x => x.passage === c.args[0] && x.to === c.args[2]));
  }
  duration(passage: string): string {
    const m = ActionTime.passage(this.world, passage);
    return m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`;
  }
  // The country's chart the screen gives every turn (its areas, the ways between them, the land: the menu, the
  // scenery and the facets read it), kept from one world to the next while nothing it read has been written and the
  // company has been where it had been, in the same country (see KeptParts); where on it the company stands is marked
  // on the plan kept (ChartHere). A step within a town had drawn the whole chart again (OR-1601).
  static kept(world: World, actor: string, entities: Map<string, Entity>, at: { visited: Set<string>; here: string }):
    { region?: RegionChart } {
    return this.part(world, actor, entities, { ...at, part: 'region' });
  }
  // The plan of the rooms about the company (the level or area it is on, above or below ground), which only the page
  // draws, and only in some scenes (a site's rooms, a level's plan): a view worked out when a client draws it
  // (ScreenViews), never for every turn's screen (OR-8587: about 0.7 ms of a still turn's 5 for the chart, which the
  // runner and the terminal never drew).
  static rooms(world: World, actor: string, entities: Map<string, Entity>, at: { visited: Set<string>; here: string }):
    { chart?: Chart } {
    return this.part(world, actor, entities, { ...at, part: 'rooms' });
  }
  // A part of the chart kept by what it was drawn from: the rooms by the plan the company stands on, the region by
  // the country; each by where the company has been and whether it is in the dark.
  private static part(world: World, actor: string, entities: Map<string, Entity>,
    at: { visited: Set<string>; here: string; part: 'rooms' | 'region' }): { chart?: Chart; region?: RegionChart } {
    const model = new ChartModel(world, actor, entities), stands = model.standing(at.here), part = at.part;
    if (entities !== ObservationText.presented(world)) {
      return model.marked(model.charting(part, at.visited, stands), stands);
    }
    const plan = ChartModel.parts.of(world, { actor, part, stands, visited: at.visited });
    return ChartHere.same(world.module, `${actor}:${part}`, model.marked(plan, stands));
  }
  // A part of the chart as a node of the presenter graph (OR-8596): kept by what it is drawn from, and asking the known
  // ways as a node, so that where the known ways are worked out again to the same ways (a step somewhere new that adds
  // no way to the country's), the region holds (early cutoff).
  private static readonly parts = new PresenterNode('chart part', { key: ChartModel.partKey, read: ChartModel.drawn });
  private static partKey(this: void, { actor, part, stands, visited }: PartAt): string {
    return [part, actor, ...part === 'rooms' ? [stands.home?.id, stands.below] : [stands.region], stands.across,
      stands.dark, ...visited].join('\u0000');
  }
  private static drawn(this: void, world: World, { actor, part, stands, visited }: PartAt) {
    return new ChartModel(world, actor, ObservationText.presented(world)).charting(part, visited, stands);
  }
  private charting(part: 'rooms' | 'region', visited: Set<string>, stands: Standing) {
    return part === 'rooms' ? this.rooms(visited, stands) : this.regional(visited, stands);
  }
  // The chart whole, drawn afresh: the rooms' plan and the region (the chart view's oracle: ScreenViews).
  build(visited: Set<string>, here: string): { chart?: Chart; region?: RegionChart } {
    const stands = this.standing(here);
    return this.marked(this.plan(visited, stands), stands);
  }
  // Where the company stands, as the chart is drawn from it: the plan it is on, whether it is below ground there, the
  // country it is in (aboard a vessel, where she is), and the country whose open country it may go across.
  private standing(here: string): Standing {
    const home = this.floor(here), place = this.afloat(here), area = this.regionalArea(place)?.id;
    return { here, home, below: this.under(here) && home?.space?.kind !== 'level', place, area,
      region: this.regionOf(area), across: this.home(), dark: Ways.dark(this.world, this.actor) };
  }
  private lands(chart: LandChart, ways?: ReadonlyMap<string, readonly string[]>): LandModel {
    return new LandModel(chart, this.entities, ways, HexBoundary.doorways(this.world.module));
  }
  // A plan with where the company stands on it (see ChartHere).
  private marked(plan: { chart?: Chart; region?: RegionChart }, stands: Standing) {
    const chart = stands.region ? PresentationResources.readings().chart(this.world.module, stands.region) : undefined;
    return ChartHere.marked(plan, stands, chart && this.lands(chart));
  }
  // The chart as it is drawn from where the company stands, with nowhere on it marked as where it is (see marked).
  private plan(visited: Set<string>, stands: Standing): { chart?: Chart; region?: RegionChart } {
    return { ...this.rooms(visited, stands), ...this.regional(visited, stands) };
  }
  private regional(visited: Set<string>, stands: Standing): { region?: RegionChart } {
    if (!this.connected()) { return {}; }
    return this.region(this.ways(visited, false, { home: stands.across, dark: stands.dark }), visited, stands);
  }
  // Whether the world has ways at all: a world of no passages draws no chart.
  private connects() { return this.world.related('connects'); }
  private connected(): boolean { return this.world.module.relations.some(r => r.name === 'connects'); }
  // The plan of the rooms about where the company stands, and the ways out of it (see plan).
  private rooms(visited: Set<string>, stands: Standing): { chart?: Chart } {
    if (!this.connected()) { return {}; }
    return new RoomsPlan(this.world, this.entities, this)
      .drawn(this.ways(visited, false, { home: stands.across, dark: stands.dark }), visited, stands);
  }
  private under(id: string): boolean { return this.entities.get(id)?.space?.shelter === 'underground'; }
  // Records the area containing a place on the region chart; returns the area's id when it can be drawn.
  private mark(areas: Map<string, RegionChart['areas'][number]>, id: string, visited: Set<string>) {
    const a = this.regionalArea(id);
    if (!a) { return undefined; }
    const row = areas.get(a.id) ?? { id: a.id, name: a.name, kind: a.space!.kind, x: 0, y: 0, visited: false,
      here: false, ...this.form(a.id, 'landform') };
    row.visited ||= visited.has(id);
    areas.set(a.id, row);
    this.within.set(id, a.id);
    return a.id;
  }
  private readonly within = new Map<string, string>();
  // What land an area is (landform: land_river…), or a region's terrain, when the world says.
  private form(id: string, relation: 'landform' | 'terrain'): { form?: string } {
    const f = this.world.one(relation, id);
    return f ? { form: f.replace(/^.*__/, '').replace(/^land_/, '') } : {};
  }
  // The region a place lies in (or the plane, for a place in one with no region): one region is drawn at a time.
  // The country a place lies in, for its map: the outermost region over it (a province's places, an adventure's
  // valley installed within a country, are drawn on that country's land: Mission 18's Gate B).
  regionOf(id: string | undefined): string | undefined {
    if (!id) { return undefined; }
    const line = Spatial.ancestry(this.entities, id);
    return (line.findLast(e => e.space!.kind === 'region') ?? line.find(e => e.space!.kind === 'plane'))?.id;
  }
  // A way of the country drawn on its chart: both ends in it, and not across its open country.
  private charted(w: WayInfo, home: string | undefined): boolean {
    return this.regionOf(w.from) === home && this.regionOf(w.to) === home && !this.overland(w);
  }
  // A way across the open country (see RegionTracts): the land itself, not a line on it.
  private overland(w: WayInfo): boolean { return this.world.one('passageKind', w.passage) === 'way_overland'; }
  // What the company has looked out over (see LandModel.explored).
  surveys(): Surveys {
    const c = this.country;
    return { surveyed: c.looked('surveyed'), well: c.looked('surveyedWell'), dim: c.looked('surveyedDim') };
  }
  private told(passage: string): boolean { return this.country.toldOf(passage); }
  private trail(edges: Map<string, RegionChart['edges'][number]>, w: WayInfo, land: LandModel) {
    const key = [w.from, w.to].sort().join('|'), course = land.course(w.from, w.to);
    if (course && !edges.has(key)) {
      edges.set(key, { from: w.from, to: w.to, label: `${w.name} · ${this.duration(w.passage)}`, status: w.status,
        ...course });
    }
  }
  // Aboard a vessel (decks: a ship's decks, a place that is also a thing somewhere), where the company is on the map is
  // where she is: alongside, at the quay on the country's land; under way, at her station on the sea's chart. Her own
  // plan is still the local one (the Dorothea's voyage had been on no map at all:
  // doc/imbar/19-sea-region.md (archived: docs-prune-2026-12-28)).
  private afloat(place: string): string {
    const w = this.world;
    for (const r of w.relates('decks') ? w.related('decks') : []) {
      const at = w.one('at', r.args[0]!);
      if (at && this.inside(place, r.args[1]!)) { return at; }
    }
    return place;
  }
  private region(ways: WayInfo[], visited: Set<string>, stands: Standing): { region?: RegionChart } {
    const areas = new Map<string, RegionChart['areas'][number]>(), edges = new Map<string, RegionChart['edges'][number]>();
    const home = stands.region;
    const chart = home ? PresentationResources.readings().chart(this.world.module, home) : undefined;
    // A country with no land of its own (the space between two worlds) is not charted. A world that says no country has
    // no map either, but which areas there are and the ways between them are known of it all the same.
    if (home && !chart) { return {}; }
    const land = chart && this.lands(chart, this.joined());
    for (const v of [...visited].filter(v => this.regionOf(v) === home)) { this.mark(areas, v, visited); }
    // What the company has been told of (a site named to it, leadsTo) is on its map too, before it has been there.
    const told = this.leads().filter(p => this.regionOf(p) === home), routes = this.routes();
    for (const t of told) { this.mark(areas, t, visited); }
    const drawn = this.drawn(ways, visited, routes);
    for (const w of drawn.filter(x => this.charted(x, home))) {
      const a = this.mark(areas, w.from, visited), b = this.mark(areas, w.to, visited);
      // A trail within a stretch of wild country is drawn on the land too, from landmark to landmark, once the company
      // has walked from either end of it or been told it (not merely for knowing the country's roads).
      if (a && a === b && land && (visited.has(w.from) || visited.has(w.to) || this.told(w.passage))) {
        this.trail(edges, w, land);
      }
      if (!a || !b || a === b) { continue; }
      const key = [a, b].sort().join('|');
      if (!edges.has(key)) {
        edges.set(key, { from: a, to: b, label: `${w.name} · ${this.duration(w.passage)}`, status: w.status,
          ...land?.course(w.from, w.to, w.passage), ...w.reason ? { reason: w.reason } : {} });
      }
    }
    // Each area where it stands on the land; one with no cell of its own, where what it lies in stands: a province's
    // towns at its way in (Cobble Ring and Lowmere had been drawn in the far corner of the country: the navigation
    // review).
    for (const a of areas.values()) {
      const cell = chart && (land?.cell(a.id) ?? this.held(a.id, chart));
      if (chart && cell !== undefined) { a.x = cell % chart.width; a.y = Math.floor(cell / chart.width); }
    }
    const terrain = home ? this.form(home, 'terrain').form : undefined;
    return areas.size > 1 || (chart && areas.size) ? { region: { areas: [...areas.values()], edges: [...edges.values()],
      within: Object.fromEntries(this.within), ...terrain ? { terrain } : {},
      ...land ? { land: this.glossed(land.land({ visited, told, sighted: this.sighted(), routes,
        surveys: this.surveys(), walked: this.walked(visited) }, drawn, [...areas.values()])) } : {} } } : {};
  }
  // Where an area the land sets nowhere stands: at its door, or with the first place in it that the land does set (the
  // edge of a province, at its way in), or half way along its road.
  private held(area: string, chart: LandChart): number | undefined {
    const { module } = this.world, rooms = [...EntityIndex.of(module.entities).held(area)];
    const road = rooms.map(r => chart.roads[r]).find(r => r?.length);
    return HexBoundary.cell(module, area) ?? rooms.map(r => chart.places[r]).find(c => c !== undefined)
      ?? road?.[Math.floor(road.length / 2)];
  }
  // The ways the map draws, of those the company knows (see ways): each it has stood at either end of, and each whose
  // course it was told or knows as from a map (see routes). The country's roads, which a journey may follow, are not
  // therefore drawn whole, nor the towns at their ends named, until the company comes to them or learns of them (the
  // owner's playtest, 25 November: "things were unfolding that were nowhere near where I was, and I hadn't explored
  // yet"; OR-741). Where the company has been everywhere, or knows the country as from a map, every way is drawn.
  private drawn(ways: WayInfo[], visited: Set<string>, routes: readonly string[]): WayInfo[] {
    const told = new Set(routes);
    return ways.filter(w => visited.has(w.from) || visited.has(w.to) || told.has(w.passage));
  }
  // The ways it has been to both ends of, for the land along them (LandModel.known); a stretch is lit as stood in.
  private walked(visited: Set<string>): Walked[] {
    if (!this.connected()) { return []; }
    // Of the ways at the places it has been to alone, in the order the world holds them: every way of the country had
    // been gone through for each map.
    const all = this.connects(), at = WaysInto.ends(all), near = new Set([...visited].flatMap(id => at.get(id) ?? []));
    return all.filter(c => near.has(c))
      .filter(({ args: [, ...ends] }) => ends.every(id => visited.has(id) && !LandModel.tract.test(id)))
      .map(c => ({ passage: c.args[0]!, from: c.args[1]!, to: c.args[2]! }));
  }
  // The places each is joined to by a way, for where a place with no cell of its own stands (see LandModel.stands).
  private joined(): ReadonlyMap<string, readonly string[]> { return WaysInto.onward(this.connects()); }
  // A name is glossed (Westron for "battle gate") once the company knows the place by it: a ruin seen from a tower,
  // known only by its look, is not explained by a name it has not learned.
  // Which of them are learnt, a node of its own (OR-10280): every fact learnt had drawn the region again, though no
  // name of it was among them.
  private glossed(land: NonNullable<RegionChart['land']>): NonNullable<RegionChart['land']> {
    const ids = Object.keys(land.glosses), kept = ids.length && this.entities === ObservationText.presented(this.world);
    const learnt = new Set(kept ? ChartModel.learnt.of(this.world, ids) : ChartModel.names(this.world, ids));
    return { ...land, glosses: Object.fromEntries(Object.entries(land.glosses).filter(([id]) => learnt.has(id))) };
  }
  private static readonly learnt = new PresenterNode('names learnt', { key: ChartModel.namesKey, read: ChartModel.names });
  private static namesKey(this: void, ids: string[]): string { return ids.join('\u0000'); }
  private static names(this: void, world: World, ids: string[]): string[] {
    return ids.filter(id => ChartModel.learned(world, id));
  }
  private static learned(world: World, id: string): boolean {
    const e = world.module.entities.find(x => x.id === id);
    return !e?.alias || ObservationText.known(world, e) === e.name;
  }
  // The places it has seen with its own eyes, from afar: from high ground, or looking out over the open country (a
  // sign perceived teaches its fact as witnessed), not only been told of (see LandModel.land).
  private sighted(): string[] { return [...this.country.sighted]; }
  // The ways whose course the company knows, not only that they are there: a track's secret told it, the directions a
  // fact gives landmark by landmark, and with wayfinding every road and path of the country, as from a map. Not the
  // ways into a place merely heard of, which a journey toward it may take (see toldWays), nor the country's roads,
  // which its folk would direct anyone along (see LandModel.land).
  private routes(): string[] {
    const w = this.world, told = this.directions();
    if (!this.country.wayfinding) { return told; }
    return [...told, ...w.related('passageKind').filter(r => ChartModel.regional.includes(r.args[1]!))
      .map(r => r.args[0]!)];
  }
  // The ways told: a track hidden until its way is known, once someone has told it; and the ways a fact tells,
  // landmark by landmark (leadsVia).
  private directions(): string[] { return [...this.country.directions]; }
  // The places facts the company knows lead to; and the places its aims name, a site by its outside (an aim to bring
  // the crown out from under Lapistumul had left the barrow on the map as "a barrow, not yet made out": Mission 19).
  private leads(): string[] { return [...this.country.told, ...this.aimed()]; }
  private aimed(): string[] {
    const w = this.world, named = this.country.aimed();
    const sites = new Set([...named].flatMap(id => this.siteOf(id) ?? []));
    // No site named, no way out of one to find: every way of the world had been gone through for none (OR-860).
    const outsides = !sites.size ? [] : w.related('connects').flatMap(r => [[r.args[1]!, r.args[2]!], [r.args[2]!, r.args[1]!]] as const)
      .flatMap(([a, b]) => sites.has(this.siteOf(a) ?? '') && !this.siteOf(b) ? [b] : []);
    // The site an aim names is on the map, heard of (never its rooms: the way in is for the company to find): "Bring
    // the crown out of Nocsrecs" had named a barrow the map did not show (the owner's evidence sessions, 7 November).
    return [...new Set([...[...named].filter(id => this.entities.get(id)?.space && !this.siteOf(id)), ...sites,
      ...outsides])];
  }
  // The site a place is in, worked out once a chart for each place (a way's two ends, every way of the world).
  private siteOf(id: string): string | undefined {
    if (!this.sites.has(id)) { this.sites.set(id, Spatial.ancestry(this.entities, id).find(e => e.space?.kind === 'site')?.id); }
    return this.sites.get(id);
  }
  private readonly sites = new Map<string, string | undefined>();
}
