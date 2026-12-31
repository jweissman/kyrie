import { PlayerFrame } from './player-frame';
import type { CampaignView } from '../campaign-view';
import { LineIndex, MercyCommands, type Entity, type Module, type World, ObservationText, EntityIndex, Spatial,
  WorldMemo, Earned, ModuleWriter } from 'kyr-lang';
import { VisitedPlaces } from './visited-places';
import { WaysInto } from './ways-into';
import { AboutTown } from './about-town';
import { KeptParts } from './kept-parts'; import { ChartModel } from './chart-model';
import { HexBounds } from '../topology/hex-bounds';
import { LandModel } from './land-model';
import { Overland } from './overland';
import { Passages } from './passages';
import { type WayInfo, WayBars, Ways } from '../process';
import { PresenterNode } from './presenter-graph';
import type { Stand } from './stand';
import type { Chart, Screen } from './screen-types';
import { CompanySenses } from './company-senses';
import { SiteOutsides } from './site-outsides';

// One leg of a journey: by what way, from where to where, and how long it takes.
interface Told { from: string; to: string }
export interface Leg extends Told { passage: string; way: string; minutes: number }
// The nearest way to a place: its minutes and its legs, and how many of them go onto or off a road.
export interface Way { minutes: number; legs: Leg[]; roads: number }
// What a search goes by: only ways open now (clear), across the open country besides (roam), the ways something
// bars besides (barred), never one that needs what the company has not got (able), nor one there is no coming back by,
// which a journey stops before (back); within one area (area), so many legs at most (legs), and its first leg only to
// one of these (first).
export interface Over {
  clear?: boolean; roam?: boolean; barred?: boolean; able?: boolean; back?: boolean; area?: string; legs?: number;
  first?: ReadonlySet<string>;
  // but: no way into any of these places.
  but?: ReadonlySet<string>;
}
// Every place reached from one, in the order settled, with its nearest way.
export interface Tree { order: string[]; best: Map<string, Way>;
  // The first place settled within each place (see firstWithin).
  within?: { byId: Map<string, Entity>; first: Map<string, string> } }
// A search as last made from a place: what it was kept by (token), the ways it went over (as known then, or since,
// where what was added changed nothing of it: see grown), and the tree it found.
interface Searched { token: string; ways: readonly WayInfo[]; tree: Tree }
// sides: the ways of the walks out to the hex's sides (HexBounds.ways), each the one way home from where it goes.
type Flags = { clear: boolean; roam: boolean; barred: boolean; sides: ReadonlySet<string> };
// A search asked of the presenter graph: by its key and what it is kept by (token), from where, over what, by whom,
// and where the company has been, which the known ways turn on (with the streets of a town it has stood in).
interface SearchAt { key: string; token: string; actor: string; from: string; over: Over; been: string[] }

// The one way-finder over the ways the company knows (AR-21): those it has walked from, been told of, the country's
// roads (which its folk know), and with wayfinding every road and path of the country (see ChartModel.ways). Every
// route the engine lays is laid by it: the journey's legs (Itineraries), the gold's step toward an aim (Glance), what
// an aim's lead reckons nearest (AimLeading), the way out of an enclosed place (AimRoute); and the map draws the
// journey's stops. So the way led, the way drawn and the way walked are one. Its measure is the minutes a way takes
// as the company reckons them (Overland), and a road counts only where it shortens the way: of two ways as quick, the
// one that goes onto no road (the owner, 19 November: routes "double back to touch a road then leave it", which is
// not a real speedup), then the one of fewer legs (OR-35). Never through a place the company does not know: a way
// leads only from somewhere it has been or has been told of.
// What the ways known come to from where the company stands, read for its leads (FrameLeads): the module's places by
// id, every place's nearest way, every way, the clear ones a step off, the quickest first, and the ways that are the
// open country itself; of a place, its name, whether going there leaves the hex, and whether it stands on the land.
export interface Reached {
  at: string; byId: Map<string, Entity>; tree: Tree; ways: readonly WayInfo[]; steps: Leg[];
  overland: () => ReturnType<typeof Ways.overland>;
  name: (id: string) => string; leaves: (to: string[]) => boolean; placed: (id: string) => boolean;
}
export class KnownWays {
  // Read once while nothing they read is written (and what they read noted wherever they are asked again: WorldMemo).
  private static readonly read = new WorldMemo<WayInfo[]>(true);
  // The known ways from each place (see Itineraries.graph).
  static graph(campaign: CampaignView, clear = false, roam = false, barred = false): Map<string, WayInfo[]> {
    return this.grouped(this.known(campaign, roam), this.flags(campaign.module, { clear, roam, barred }));
  }
  // Every way the company knows, one barred among them, and one off into the open country, which no journey is laid
  // over (edges): for a map of them (HexView). roam: and those across the open country, as a search that roams asks.
  static every(campaign: CampaignView, roam = false): readonly WayInfo[] { return this.known(campaign, roam); }
  // The site a place the company is sent to is a room of, or stands outside of (the mound a barrow's door is in).
  static site(campaign: CampaignView, place: string): string | undefined {
    return SiteOutsides.site(campaign.world, EntityIndex.of(campaign.module.entities).byId, place);
  }
  static reached(campaign: CampaignView, at: string): Reached {
    const { module, world } = campaign, ways = this.every(campaign);
    const steps = ways.filter(w => w.from === at && w.status === 'open')
      .map(w => ({ passage: w.passage, way: w.name, from: at, to: w.to, minutes: Overland.minutes(campaign, w) }))
      .sort((a, b) => a.minutes - b.minutes);
    return { at, byId: EntityIndex.of(module.entities).byId, tree: this.tree(campaign, at), ways, steps,
      overland: Ways.overland.bind(Ways, world), name: ObservationText.label.bind(ObservationText, world),
      leaves: Passages.leaves.bind(Passages, module, at), placed: Overland.placed.bind(Overland, campaign) };
  }
  // A map of what the company knows, worded by the names it has for things, kept while nothing read of the world is
  // written and `from` is as it was (KeptParts); whole, drawn afresh.
  static mapped<T>({ world }: CampaignView, at: { key: string; from: string; whole: boolean },
    read: (names: ReadonlyMap<string, Entity>) => T): T {
    return at.whole ? read(ObservationText.presented(world))
      : KeptParts.of(world, at.key, at.from, () => read(ObservationText.presented(world)));
  }
  private static flags(m: Module, over: Over): Flags {
    return { clear: !!over.clear, roam: !!over.roam, barred: !!over.barred, sides: HexBounds.ways(m) };
  }
  private static grouped(ways: readonly WayInfo[], flags: Flags): Map<string, WayInfo[]> {
    const graph = new Map<string, WayInfo[]>();
    for (const w of this.edges(ways, flags).values()) {
      const from = graph.get(w.from);
      if (from) { from.push(w); } else { graph.set(w.from, [w]); }
    }
    return graph;
  }
  // Every way the company knows, as the chart reads them (and across the country not yet seen, roaming).
  private static known(campaign: CampaignView, roam: boolean): WayInfo[] {
    const actor = campaign.playerActor!, at = `${actor}:${VisitedPlaces.upTo(campaign)}:${roam}`;
    const been = this.been.bind(this, campaign, actor);
    return this.read.of(campaign.world, at, () => roam ? [...this.chart(campaign).ways(been(), true),
      ...Overland.unseen(campaign)] : this.chart(campaign).ways(been()));
  }
  // The places a company has been, with the heart of every quarter of a town it has stood anywhere in: a town's streets
  // are known to whoever has stood in it (ways follow topology, OR-8098: the shops off the market street had been no
  // walk from the inn until the street was walked, so "To Mik's salt-house" was gone from the taproom; and a life
  // begun at the salt-pans knew no way out of the town).
  private static streets(world: World, visited: Set<string>): Set<string> {
    if (!world.relates('heartOf')) { return visited; }
    // (Not the town's own heart, the green: what is off it is known once it has been stood on, as before.)
    const hearts = world.related('heartOf').filter(r => !r.args[0]!.endsWith('_q_green'))
      .map(r => [r.args[0]!.replace(/_q_[a-z]+$/, ''), r.args[1]!] as const);
    const towns = new Set(hearts.map(([t]) => t).filter(t => [...visited].some(v => v.startsWith(`${t}_`))));
    return towns.size ? new Set([...visited, ...hearts.filter(([t]) => towns.has(t)).map(([, h]) => h)]) : visited;
  }
  // The way to take first for a step written to a place of the town in another quarter (Journey.byQuarter): one of
  // the choices that goes to a quarter's heart from which a way of that name, or to a place of that name, goes.
  static quarterWay<O extends { command: string }>(campaign: CampaignView, step: string, choices: O[]): O | undefined {
    const way = /^\^?(?:To|Into|Take) (.+)$/.exec(step)?.[1], world = campaign.world;
    if (!world.relates('heartOf')) { return undefined; }
    let named: RegExp;
    try { named = new RegExp(way ? `^${way}` : step, 'i'); } catch { return undefined; }
    const hearts = new Set(world.related('heartOf').map(r => r.args[1]!)), byId = ObservationText.presented(world);
    const ways = world.related('connects')
      .filter(c => [byId.get(c.args[2]!)?.name, byId.get(c.args[0]!)?.name,
        `${byId.get(c.args[0]!)?.name} to ${byId.get(c.args[2]!)?.name}`].some(n => named.test(n ?? '')));
    const onward = new Set(ways.map(w => w.args[1]!));
    const offered = PlayerFrame.only(campaign, new Set(['go']));
    const first = new Set(offered.flatMap(({ action, choice }) => {
      const h = action.bindings?.destination;
      return action.schema === 'go' && h && hearts.has(h) && onward.has(h) ? [choice.id] : [];
    }));
    return choices.find(c => first.has(c.command));
  }
  // A script may name a passage that no longer opens here. Read the recorded public invocation,
  // including its arity, without asking today's offer to resolve it.
  static recordedWay(text: string): { passage: string; destination: string } | undefined {
    try {
      const { step, within } = MercyCommands.read(text);
      if (!within.length && step.kind === 'act' && step.verb === 'go' && step.args.length === 2) {
        return { passage: step.args[0]!, destination: step.args[1]! };
      }
    } catch { return undefined; }
  }
  // A written way (`go(<passage>,<place>)`, a script's or a kept walk's) as the town's ways lie now that they follow
  // its quarters (OR-8098): from where the passage no longer opens, the way to the quarter's heart it opens off first;
  // a way out that now comes out at that heart, to there; else the act as written.
  static quarterFirst(campaign: CampaignView, act: string): string[] {
    const way = this.recordedWay(act);
    if (!way) { return [act]; }
    const w = campaign.world, { passage: p, destination: to } = way;
    const here = w.one('at', campaign.playerActor ?? 'party'), sides = w.related('connects').filter(x => x.args[0] === p)
      .map(x => x.args[1]!);
    if (!here || !sides.length || (sides.includes(here) && sides.includes(to)) || !w.relates('heartOf')) {
      return [act];
    }
    const hearts = new Set(w.related('heartOf').map(h => h.args[1]!));
    if (sides.includes(here)) {
      // Out by it to where it now comes out (its quarter's heart), and on to the place written where a way goes there.
      const out = sides.find(x => x !== here && hearts.has(x));
      const on = out && w.related('connects').find(x => x.args[1] === out && x.args[2] === to);
      return out ? [`go(${p},${out})`, ...on ? [`go(${on.args[0]},${to})`] : []] : [act];
    }
    const near = sides.find(x => x !== to && hearts.has(x));
    const step = near && w.related('connects').find(x => x.args[1] === here && x.args[2] === near);
    return step ? [`go(${step.args[0]},${near})`, act] : [act];
  }
  // Where the company has been, and the streets of a town it has stood in (Quarters.known).
  private static been(campaign: CampaignView, actor: string): Set<string> {
    return this.streets(campaign.world, VisitedPlaces.of(campaign, actor));
  }
  // The ways a search goes by, each by where it is from, its passage and where it comes to, as first listed.
  private static edges(ways: readonly WayInfo[], { clear, roam, barred, sides }: Flags): Map<string, WayInfo> {
    const edges = new Map<string, WayInfo>();
    for (const w of ways) {
      if ((w.status === 'blocked' && !barred) || (clear && w.status !== 'open')) { continue; }
      // Not seen nor been to, a place is not struck out toward: a journey goes into no open country for it. But from
      // out on the open country it crosses what it knows of it, back to a way (over the march, from a hex beside the
      // march-stone, nothing on the map had a way to it: the owner, OWN-43). And from a side of the hex walked out to,
      // back by the walk that goes there: two days out, no way home had been known, and nothing led there (OR-12340).
      if (!roam && LandModel.tract.test(w.to) && !LandModel.tract.test(w.from) && !sides.has(w.passage)) { continue; }
      // Each way from a place once (by its passage and where it comes to), as first listed.
      const key = `${w.from}\u0000${w.passage}\u0000${w.to}`;
      if (!edges.has(key)) { edges.set(key, w); }
    }
    return edges;
  }
  // The plan of the rooms about the company, as it knows their ways (ChartModel.rooms, the page's view: ScreenViews);
  // whole, the chart drawn afresh, nothing kept but what the asker keeps (the view's oracle).
  static rooms(campaign: CampaignView, at: { visited: Set<string>; here: string }, whole = false): { chart?: Chart } {
    const actor = campaign.playerActor, world = campaign.world;
    if (!actor) { return {}; }
    const entities = ObservationText.presented(world);
    const { chart } = whole ? new ChartModel(world, actor, entities).build(at.visited, at.here)
      : ChartModel.rooms(world, actor, entities, at);
    return chart ? { chart } : {};
  }
  // Each way by the name the company knows it by, as the page names it.
  private static chart(campaign: CampaignView): ChartModel {
    return new ChartModel(campaign.world, campaign.playerActor!, ObservationText.presented(campaign.world));
  }
  // The nearest way from a place to the first place settled that satisfies `to` (not the place itself), or none.
  static way(campaign: CampaignView, from: string, to: (id: string) => boolean, over: Over = {}): Way | undefined {
    const tree = this.tree(campaign, from, over), at = tree.order.find(id => id !== from && to(id));
    return at === undefined ? undefined : tree.best.get(at);
  }
  // The same, round what shuts it for good (shut) where there is a way round to that place: by no way barred, or else
  // by open ways alone, for one held by dwellers is no barred way. With the cage of a mine's shaft down and a band at
  // it, the haulage under it, been in by the ore pass, had been out of reach from the level over it, and the rest of
  // the mine with it, the page saying that the aim was here (OR-11785).
  static round(campaign: CampaignView, from: string, to: (id: string) => boolean,
    { shut, ...over }: Over & { shut: (leg: Leg) => boolean }): Way | undefined {
    const near = this.way(campaign, from, to, over), place = near?.legs.at(-1)?.to;
    if (!near?.legs.some(shut)) { return near; }
    const [open, clear] = [false, true].map(all => this.way(campaign, from, id => id === place,
      { ...over, barred: false, ...all ? { clear: true } : {} }));
    return [open, clear].find(w => w && !w.legs.some(shut)) ?? open ?? near;
  }
  // Whether the places an aim's next step is about lie across the hex before the map of the land is had, so that no
  // client draws a way there (DoableJourneys.undrawn, OR-7280).
  static across(campaign: CampaignView, screen: Pick<Screen, 'place' | 'surfaces' | 'region'>, next: readonly string[]):
    boolean {
    return !!screen.region?.land?.tracts && !Earned.has(screen.surfaces, 'the_map')
      && Passages.leaves(campaign.module, screen.place.id, next);
  }
  // The same from where the company stands, read from the world (AimAside.stands): no map of the land had, and a
  // way to those places leaving the hex.
  static unmapped(campaign: CampaignView, here: string, next: readonly string[]): boolean {
    return !Earned.has(Earned.of(campaign.world, campaign.playerActor), 'the_map')
      && Passages.leaves(campaign.module, here, next);
  }
  // The first place on that way.
  static first(campaign: CampaignView, from: string, to: (id: string) => boolean, over: Over = {}): string | undefined {
    return this.way(campaign, from, to, over)?.legs[0]?.to;
  }
  // The places on the way to the nearest place of the hex the company knows of and has not been to, by the ways it can
  // take, the first first and that place last; none where the way leaves the hex, which is the map's (Passages.leaves;
  // the owner, 25 November). A tract of open country is no such place: what a way leads on to (see LeadsOn, OR-1502).
  // By its class, never this, so that it is handed on as it is (Glance hands it to LeadsOn). but: those none leads to.
  static unseen(campaign: CampaignView, from: string, but?: (id: string) => boolean): string[] {
    const been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party'), m = campaign.module;
    const on = KnownWays.way(campaign, from, id => !been.has(id) && !LandModel.tract.test(id)
      && !CompanySenses.heardOnly(campaign, id)
      && !Passages.leaves(m, from, [id]) && !but?.(id), { able: true })?.legs.map(l => l.to) ?? [];
    return Passages.leaves(m, from, on) ? [] : on;
  }
  // Toward a place the company was told of that no way it knows comes to: the place one way on from the nearest it has
  // been in, back from that place by the fewest ways (AimLeading.told), never across the open country: the map's. And
  // where it sets out from; but: never from one of those (KeptOff).
  static told(campaign: CampaignView, place: string, but?: (id: string) => boolean): Told | undefined {
    const w = campaign.world, been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    const index = EntityIndex.of(campaign.module.entities), { byId } = index, seen = new Set([place, ...been]);
    for (const queue = [place]; queue.length;) {
      const to = queue.shift()!;
      for (const way of WaysInto.of(w.related('connects'), index, to)) {
        for (const [, from, end] of w.related('connects', way).map(c => c.args)) {
          if (!this.within(byId, end!, to) || this.within(byId, from!, to)
            || !this.shows(campaign, way, from!)) { continue; }
          if (been.has(from!) && !but?.(from!)) { return { from: from!, to: end! }; }
          if (!seen.has(from!) && !LandModel.tract.test(from!)) { seen.add(from!); queue.push(from!); }
        }
      }
    }
    return undefined;
  }
  // Whether a way shows to whoever stands where it starts: hidden from no one, or hidden till a fact is known that the
  // sight of that place teaches (the steps down between the fallen stones), for no skill of the company's.
  static shows(campaign: CampaignView, way: string, from: string): boolean {
    const w = campaign.world;
    if (w.test(ModuleWriter.call('visibleTo', way, campaign.playerActor ?? 'party'))) { return true; }
    const facts = w.relates('revealedBy') ? w.related('revealedBy', way).map(r => r.args[1]!) : [];
    return LineIndex.of(campaign.module.observations).teaching(facts)
      .some(o => o.place === from && !o.by && w.test(o.when));
  }
  // The places on the way from one place to another, the first first (both ends), or none.
  static places(campaign: CampaignView, from: string, to: string, over: Over = {}): string[] {
    if (from === to) { return [from]; }
    const legs = this.way(campaign, from, id => id === to, over)?.legs;
    return legs ? [from, ...legs.map(l => l.to)] : [];
  }
  // The nearest way from a place to every place it reaches, each settled in order of its minutes: searched once for
  // each kind of search, not once for every place asked of (the map's every area and mark had each run the whole
  // search, two thirds of a waited hour's time: Mission 21's validation profile).
  // Kept from one world to the next while nothing the search read has been written and the company has been where it
  // had been (KeptParts; what it reads of where it has been is its history's, not the world's): a screen after an act
  // that moved no one had searched the whole country's ways again (AX-05: a quarter of the screen's time).
  // And kept on where the company has been somewhere new since, if what that added to the ways the search goes over
  // changes nothing it found (see grown): a step into a shop off the green had searched the whole country again, from
  // every place a journey was planned from, for every frame the page charts (still-1201: most of the map's time).
  private static lasts = new Map<string, { module: unknown; tree: Tree }>();
  static tree(campaign: CampaignView, from: string, over: Over = {}): Tree {
    const as = `${from}|${JSON.stringify(over)}`, was = this.lasts.get(as);
    if (was && was.module === campaign.module) { return was.tree; }
    const tree = this.tree2(campaign, from, over);
    this.lasts.set(as, { module: campaign.module, tree });
    return tree;
  }
  static tree2(campaign: CampaignView, from: string, over: Over = {}): Tree {
    const actor = campaign.playerActor ?? '', visited = [...VisitedPlaces.of(campaign, actor)].sort();
    const key = `ways:${actor}:${from}:${this.key(over)}`, been = visited.join('\u0000');
    const token = KeptParts.keeping ? this.grown(campaign, key, been, { from, over }) : been;
    if (!over.roam && KeptParts.keeping) {
      return this.asked(campaign, { key, token, actor, from, over, been: visited });
    }
    return KeptParts.of(campaign.world, key, token, () => {
      const ways = this.known(campaign, !!over.roam), tree = this.search(campaign, from, over);
      this.searches(campaign.module).set(key, { token, ways, tree });
      return tree;
    });
  }
  // A search over the ways known by name alone (not roaming), a node of the presenter graph (OR-9743): keyed by the
  // search and what it is kept by (see grown), it asks the known ways of their node directly, so that what they read
  // written (a thing learnt, `knows`: the ways told) and coming out the same keeps the search (early cutoff), where a
  // part kept by every read under it had searched again: a fifth of the searches of no-lead-round's steps on a1.
  private static readonly searchNode = new PresenterNode<SearchAt, Tree>('ways searched',
    { key: KnownWays.searchKey, read: KnownWays.searching, joins: true });
  private static searchKey(this: void, at: SearchAt): string { return `${at.key}\u0001${at.token}`; }
  private static searching(this: void, world: World, at: SearchAt): Tree {
    const been = KnownWays.streets(world, new Set(at.been));
    const ways = new ChartModel(world, at.actor, ObservationText.presented(world)).ways(been);
    return KnownWays.searchOver(world, ways, at.from, at.over);
  }
  private static asked(campaign: CampaignView, at: SearchAt): Tree {
    const tree = this.searchNode.of(campaign.world, at), kept = this.searches(campaign.module);
    if (kept.get(at.key)?.tree !== tree) {
      kept.set(at.key, { token: at.token, ways: this.known(campaign, false), tree });
    }
    return tree;
  }
  // The searches last made, a module's own, the last `lately` asked for kept (as KeptParts keeps the trees).
  private static readonly searched = new WeakMap<Module, Map<string, Searched>>();
  private static searches(m: Module): Map<string, Searched> {
    const kept = this.searched.get(m) ?? new Map<string, Searched>();
    this.searched.set(m, kept);
    if (kept.size > KeptParts.lately) { kept.delete(kept.keys().next().value!); }
    return kept;
  }
  // What a search is kept by: as it was while the ways it goes over are those it went over, or what was added to them
  // since leaves it as it was (see unchanged), wherever the company has been since; else anew. Asked whenever the
  // ways differ, not only where the company has been somewhere new: a search kept is held by what it read, and a way
  // added since was not among that.
  private static grown(campaign: CampaignView, key: string, been: string, at: { from: string; over: Over }): string {
    const kept = this.searched.get(campaign.module), was = kept?.get(key);
    if (!was) { return been; }
    kept!.delete(key); kept!.set(key, was);
    const ways = this.known(campaign, !!at.over.roam);
    if (ways !== was.ways) {
      if (!this.unchanged(campaign, was, ways, at)) { return `${been}\u0001${++this.made}`; }
      was.ways = ways;
    }
    return was.token;
  }
  private static made = 0;
  // Whether the search over these ways finds what it found over the ways it went by: none of those gone or changed,
  // and each way added leads from a place it settled to one it had settled no later. A way so goes nowhere sooner (the
  // places are settled soonest first, and a way adds a leg), so it is passed over where it is come to, as if it were
  // not there: a shop's door back onto the green, the green settled before the shop.
  private static unchanged(campaign: CampaignView, was: Searched, ways: readonly WayInfo[],
    at: { from: string; over: Over }): boolean {
    const { from, over } = at, flags = this.flags(campaign.module, over);
    const old = this.edges(was.ways, flags), now = this.edges(ways, flags);
    for (const [k, w] of old) {
      const n = now.get(k);
      if (!n || n.status !== w.status || n.name !== w.name || n.oneWay !== w.oneWay) { return false; }
    }
    const settled = new Map(was.tree.order.map((id, i) => [id, i]));
    const byId = EntityIndex.of(campaign.module.entities).byId;
    for (const [k, w] of now) {
      const u = settled.get(w.from);
      if (old.has(k) || u === undefined || !this.takes(w, { over, at: w.from, from, byId })) { continue; }
      if (over.legs !== undefined && was.tree.best.get(w.from)!.legs.length >= over.legs) { continue; }
      const v = settled.get(w.to);
      if (v === undefined || v > u) { return false; }
    }
    return true;
  }
  private static key(o: Over): string {
    // A first leg kept to none of the places (first, empty) is not one kept to none (no first): the two had shared a
    // key, and a search that could go nowhere was answered by one that went everywhere (the graph's oracle, OR-9743).
    return [o.clear, o.roam, o.barred, o.able, o.back].map(x => Number(!!x)).join('') + `|${o.area ?? ''}|${o.legs ?? ''}|`
      + (o.first ? `[${[...o.first].sort().join(',')}]` : '') + (o.but ? `!${[...o.but].sort().join(',')}` : '');
  }
  private static search(campaign: CampaignView, from: string, over: Over): Tree {
    return this.searchOver(campaign.world, this.known(campaign, !!over.roam), from, over);
  }
  // The search over these ways (see tree), of the world alone.
  private static searchOver(world: World, ways: readonly WayInfo[], from: string, over: Over): Tree {
    const graph = this.grouped(ways, this.flags(world.module, over));
    const best = new Map<string, Way>([[from, { minutes: 0, legs: [], roads: 0 }]]), done = new Set<string>();
    const roads = this.roads(world.module), byId = EntityIndex.of(world.module.entities).byId, order: string[] = [];
    for (const open = [from]; open.length;) {
      open.sort((a, b) => this.sooner(best.get(a)!, best.get(b)!));
      const at = open.shift()!, so = best.get(at)!;
      if (done.has(at)) { continue; }
      done.add(at); order.push(at);
      if (over.legs !== undefined && so.legs.length >= over.legs) { continue; }
      for (const w of graph.get(at) ?? []) {
        if (!this.takes(w, { over, at, from, byId })) { continue; }
        const leg = Overland.minutes({ world }, w), was = best.get(w.to);
        const next = { minutes: so.minutes + leg, roads: so.roads + (roads.has(w.to) ? 1 : 0),
          legs: [...so.legs, { passage: w.passage, way: w.name, from: at, to: w.to, minutes: leg }] };
        if (was && this.sooner(was, next) <= 0) { continue; }
        best.set(w.to, next);
        if (!open.includes(w.to)) { open.push(w.to); }
      }
    }
    return { order, best };
  }
  // Whether a search goes by a way: not one that needs what the company has not (able), nor one there is no coming
  // back by (back), out of the area it keeps to, nor, as its first leg, to anywhere but where it may first go.
  private static takes(w: WayInfo, at: { over: Over; at: string; from: string; byId: Map<string, Entity> }): boolean {
    const { over } = at;
    return !(over.able && w.status === 'needs') && !(over.back && w.oneWay) && !(over.first && at.at === at.from && !over.first.has(w.to))
      && !over.but?.has(w.to)
      && (!over.area || this.within(at.byId, w.to, over.area));
  }
  // Which of two ways is the quicker; of two as quick, the one onto fewer roads, then the one of fewer legs.
  static sooner(a: Way, b: Way): number {
    return a.minutes - b.minutes || a.roads - b.roads || a.legs.length - b.legs.length;
  }
  static within(byId: Map<string, Entity>, id: string, place: string): boolean {
    return id === place || Spatial.ancestry(byId, id).some(e => e.id === place);
  }
  // Whether whoever stands in a place has come to another: it, or a place within it; and to a town only in the town
  // itself, not in the woods or the works that lie about it, an hour from its market-place (OR-11594), nor under it:
  // "Set out for Streamhold" had ended at the stair under the fallen stones, half an hour from its green (OR-12525).
  static comeTo(byId: Map<string, Entity>, id: string, place: string): boolean {
    const up = Spatial.ancestry(byId, id), at = up.findIndex(e => e.id === place);
    return id === place || (at >= 0 && !up.slice(0, at).some(e => AboutTown.lies(e, up[at]!)));
  }
  // The first place a tree settled that is a place or within it (see within; of a town, one of its own before any about
  // it: comeTo): each settled place's ancestry walked
  // once for the tree, not once for every place a journey is planned to (a screen plans to every lead, road, walk
  // about town and mark on the map, and each had walked the whole of the order: OR-91's profile).
  static firstWithin(tree: Tree, byId: Map<string, Entity>, place: string): string | undefined {
    let within = tree.within;
    if (within?.byId !== byId) {
      const first = new Map<string, string>(), about = new Map<string, string>();
      for (const id of tree.order) {
        if (!first.has(id)) { first.set(id, id); }
        const up = Spatial.ancestry(byId, id);
        for (const [i, e] of up.entries()) {
          const to = e.space?.kind === 'settlement' && up.slice(0, i).some(x => AboutTown.lies(x, e)) ? about : first;
          if (!to.has(e.id)) { to.set(e.id, id); }
        }
      }
      for (const [town, id] of about) { if (!first.has(town)) { first.set(town, id); } }
      // Not part of the tree's value (a search kept and one made afresh are alike: PresenterNode.equal).
      within = { byId, first };
      Object.defineProperty(tree, 'within', { value: within, writable: true, configurable: true });
    }
    return within.first.get(place);
  }
  // The roads of the country as places (a road is one place, its stretches each a way onto it): read once a module.
  private static readonly roadsOf = new WeakMap<object, Set<string>>();
  private static roads(m: Module): Set<string> {
    const kept = this.roadsOf.get(m);
    if (kept) { return kept; }
    const roads = new Set(Object.values(m.charts ?? {}).flatMap(c => Object.keys(c.roads ?? {})));
    this.roadsOf.set(m, roads);
    return roads;
  }
  // Where the company stands and the ways on from it, as the world has it (OR-8712: the aim's lead reads it, never the
  // page's rows): the world's ways on, barred or at a risk as it says (Ways.on). In the order the page lists
  // its exits (Passages.exits): the open first, the nearest kind, by name.
  private static readonly stood = new PresenterNode<{ actor: string; here: string }, Stand>('ways from here',
    { read: KnownWays.standing, joins: true });
  static stand(campaign: CampaignView, here: string): Stand {
    return this.stood.of(campaign.world, { actor: campaign.playerActor ?? 'party', here });
  }
  private static standing(this: void, w: World, { actor, here }: { actor: string; here: string }): Stand {
    const entities = ObservationText.presented(w), passages = new Passages(entities, w, actor), order = KnownWays.order;
    return { here, ways: new Ways(w, actor, entities).on(here).map(way => ({ way,
      rank: order.indexOf(passages.transition(here, way.to)), name: entities.get(way.to)?.name ?? way.to }))
      .sort((a, b) => Number(a.way.barred) - Number(b.way.barred) || a.rank - b.rank || a.name.localeCompare(b.name))
      .map(l => l.way) };
  }
  private static readonly order = ['walk', 'enter', 'leave', 'level', 'ascend', 'descend', 'travel', 'cross_plane'];
  // What stands on the way from one place to the next and bars it now (the speaking door, sealed).
  static bar(campaign: CampaignView, from: string, to: string): string | undefined {
    return WayBars.at(campaign, from, to);
  }
  // The way the company knows toward a place, shut now where it opens only while something is so (WayBars.closed), and
  // why, in its author's words. One reading, wherever along the way it is shut: the road into Grovewatch had said
  // "Morrow keeps the ford gate by day", and the market-place one way back, that nothing went on along it, with no
  // word of why nor of where (OR-10860). Or shut by what stands in it (a locked door), where no other way there is
  // known.
  static shut(campaign: CampaignView, here: string, to: ReadonlySet<string>): string | undefined {
    const there = KnownWays.lies.bind(KnownWays, campaign, to), ways = this.graph(campaign, false, false, true);
    const legs = this.way(campaign, here, there, { barred: true })?.legs ?? [];
    const leg = legs.find(l => WayBars.closed(campaign, l.passage))
      ?? (this.way(campaign, here, there) ? undefined : legs.find(l => this.why(ways, l)));
    const said = leg && this.why(ways, leg), end = legs.at(-1)?.to;
    return said && end ? `The way toward ${ObservationText.label(campaign.world, end)} is shut now. ${said}` : undefined;
  }
  private static lies(campaign: CampaignView, to: ReadonlySet<string>, id: string): boolean {
    const { byId } = EntityIndex.of(campaign.module.entities);
    return [...to].some(t => this.within(byId, id, t));
  }
  private static why(ways: ReadonlyMap<string, readonly WayInfo[]>, leg: Leg): string | undefined {
    return ways.get(leg.from)?.find(w => w.passage === leg.passage)?.reason;
  }
}
