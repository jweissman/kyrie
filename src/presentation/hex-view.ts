import { EntityIndex, Spatial, type Entity, type Module } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { HexBoundary } from '../hex-boundary';
import { RegionIds } from '../region-ids';
import { HexBounds } from '../topology/hex-bounds';
import { HexLayout, type Point } from '../topology/hex-layout';
import { ModuleGraph } from '../topology/module-graph';
import type { GraphWay, PlaceGraph } from '../topology/place-graph';
import { AimLeading } from './aim-lead';
import { Carriers } from './carriers';
import { KnownWays } from './known-ways';
import { LandModel } from './land-model';
import type { HexDrawn, HexPlace, HexWay } from './screen-types';
import { Undertakings } from './undertakings';
import { VisitedPlaces } from './visited-places';

// A hex as its module has it, all of it, known or not: each room by the place it is drawn as (of), where each such
// place stands (at), the ways between two of them, the places that go down under the ground, and what a map of it shows
// (charted): the places come to from its town by ways nobody has to find or make, and those ways.
interface Laid { of: Map<string, string>; at: Map<string, Point>; ways: Map<string, GraphWay>; deep: Set<string>;
  charted: { places: Set<string>; ways: GraphWay[] } }

// The hex the company is in, as the company knows it (OR-10939, OR-9205; DR-313, DR-380, DR-409): the module's own
// places and ways (src/topology), and of them those the company has been to or knows a way to; never one it has not
// heard of, nor how many are left; but a company that carries a map of the district (an item that charts) knows by it
// every place and way of the hex that is there to be drawn, though never one that has to be found. Where each stands
// is worked out from the whole hex once, so that nothing moves as more is found. Read only: it offers no act, and
// changes no row of the page. None where the company stands on no drawn land.
export class HexView {
  // Kept from one world to the next while nothing it read is written, and the company stands where it did, has been
  // where it had, follows the aim it did and carries a map of it or none (KeptParts); whole, read afresh (the view's
  // oracle: ScreenViews).
  static of(campaign: CampaignView, here: string, whole = false): HexDrawn | undefined {
    const actor = campaign.playerActor;
    if (!actor) { return undefined; }
    const from = `${here}|${VisitedPlaces.of(campaign, actor).size}|${Undertakings.followed(campaign)?.id ?? ''}`
      + `|${this.charts(campaign)}`;
    return KnownWays.mapped(campaign, { key: `hex:${actor}`, from, whole }, names => this.read(campaign, here, names));
  }
  // What the hex is worked out from, read a step at a time before it is asked for (EngineHex: a press is heard between
  // two of them): the ways of the module, the hex each of its places is in, and this one laid out. Nothing, where the
  // hex is laid out already.
  static *ready(campaign: CampaignView, here: string): Generator<void> {
    const m = campaign.module;
    HexBoundary.ready(m);
    yield;
    const stands = this.standing(m, here), hex = stands && HexBoundary.hex(m, stands);
    if (!hex || HexBoundary.holds(m, `laid:${hex}`)) { return; }
    const all = ModuleGraph.of(m, '');
    yield;
    for (const [i, p] of all.places.entries()) {
      HexBoundary.hex(m, p.id);
      if (i % this.step === 0) { yield; }
    }
    this.laid(m, hex, all);
  }
  private static readonly step = 100;
  private static read(campaign: CampaignView, here: string, names: ReadonlyMap<string, Entity>): HexDrawn | undefined {
    const m = campaign.module, actor = campaign.playerActor, stands = this.standing(m, here);
    const hex = stands && HexBoundary.hex(m, stands), laid = hex ? this.laid(m, hex) : undefined;
    const cell = hex ? HexBoundary.cell(m, stands!) : undefined;
    if (!actor || !hex || !laid || cell === undefined) { return undefined; }
    const been = new Set([...VisitedPlaces.of(campaign, actor)].flatMap(p => laid.of.get(p) ?? []));
    const chart = this.charts(campaign) ? laid.charted : undefined;
    const ways = this.ways(campaign, laid, chart?.ways), mine = laid.of.get(stands);
    const aim = this.aim(campaign, here, laid), known = new Set([...been, ...chart?.places ?? [],
      ...ways.flatMap(w => [w.from, w.to]), ...mine ? [mine] : []]);
    const land = m.charts?.[hex.slice(0, hex.indexOf(':'))];
    return { id: hex, name: this.named(m, laid, names), cell, ways,
      places: [...known].filter(id => laid.at.has(id)).sort().map(id => {
        const [x, y] = laid.at.get(id)!, sign = land?.kinds?.[id] ?? land?.signs?.[id];
        return { id, name: names.get(id)?.name ?? id, kind: this.kind(m, laid, id), x, y, ...sign ? { sign } : {},
          ...id === mine ? { here: true as const } : {}, ...been.has(id) ? { been: true as const } : {},
          ...id === aim ? { aim: true as const } : {} };
      }) };
  }
  // Whether anyone of the company carries a map of the district.
  private static charts(campaign: CampaignView): boolean {
    return [...Carriers.kinds(campaign)].some(kind => !!campaign.catalog.find(kind)?.charts);
  }
  // Where the company stands on the open land: its own place, or, gone into an adventure by its way in within the hex,
  // that way in.
  private static standing(m: Module, here: string): string | undefined {
    if (HexBoundary.hex(m, here)) { return here; }
    const way = RegionIds.wayTo(here);
    return way && EntityIndex.of(m.entities).byId.has(way) ? way : undefined;
  }
  // The place drawn that the aim's next step lies in, as far as the company knows where it lies.
  private static aim(campaign: CampaignView, here: string, laid: Laid): string | undefined {
    const lead = AimLeading.of(campaign, KnownWays.stand(campaign, here));
    return lead && AimLeading.lying(campaign, lead).map(p => laid.of.get(p)).find(p => p !== undefined);
  }
  // What the hex is called: its open country, by its name ("the country about Thornhaven").
  private static named(m: Module, laid: Laid, names: ReadonlyMap<string, Entity>): string {
    const all = [...laid.at.keys()], byId = EntityIndex.of(m.entities).byId;
    const of = all.find(id => LandModel.tract.test(id)) ?? all.find(id => byId.get(id)?.space?.kind === 'settlement');
    return of ? names.get(of)?.name ?? of : '';
  }
  private static kind(m: Module, laid: Laid, id: string): HexPlace['kind'] {
    const kind = EntityIndex.of(m.entities).byId.get(id)?.space?.kind;
    return kind === 'settlement' ? 'town' : HexBounds.of(m).some(s => s.edge === id) ? 'edge'
      : RegionIds.wayIn(id) ? 'way' : laid.deep.has(id) ? 'deep' : kind === 'site' ? 'site' : 'open';
  }
  // The ways it knows between two of the places drawn, the quickest of any two alike, one open before one barred: a
  // town's streets and a site's rooms are the town's and the site's own. charted: those a map of it shows besides.
  private static ways(campaign: CampaignView, laid: Laid, charted: readonly GraphWay[] = []): HexWay[] {
    const out = new Map<string, HexWay>();
    for (const w of KnownWays.every(campaign)) {
      const from = laid.of.get(w.from), to = laid.of.get(w.to), way = laid.ways.get(w.passage);
      if (!from || !to || from === to || !way) { continue; }
      const barred = w.status === 'blocked', key = [from, to].sort().join(' '), was = out.get(key);
      const quicker = !was || way.minutes < was.minutes;
      if (was && (!!was.barred === barred ? !quicker : barred)) { continue; }
      out.set(key, { id: w.passage, from, to, kind: way.kind, minutes: way.minutes,
        ...barred ? { barred: true } : {} });
    }
    for (const w of charted) {
      const key = [w.a, w.b].sort().join(' ');
      if (!out.has(key)) { out.set(key, { id: w.id, from: w.a, to: w.b, kind: w.kind, minutes: w.minutes }); }
    }
    return [...out.values()].sort((a, b) => a.id < b.id ? -1 : 1);
  }
  // The whole hex of a module, laid out once for it, and again once the module holds more (an adventure joined).
  // all: the places of the module and the ways between them, where they are read already (ready).
  private static laid(m: Module, hex: string, all?: PlaceGraph): Laid | undefined {
    return HexBoundary.kept(m, `laid:${hex}`, () => this.lay(m, hex, all ?? ModuleGraph.of(m, '')));
  }
  private static lay(m: Module, hex: string, all: PlaceGraph): Laid | undefined {
    const byId = EntityIndex.of(m.entities).byId, of = new Map<string, string>();
    const deep = new Set<string>(), rooms = all.places.filter(x => HexBoundary.hex(m, x.id) === hex);
    const apart = this.apart(byId, rooms, all.ways);
    for (const p of rooms) {
      const as = apart.has(p.id) ? p.id : this.as(byId, p.id);
      of.set(p.id, as);
      if (p.depth > 0 && (as !== p.id || apart.has(as))) { deep.add(as); }
    }
    const places = [...new Set(of.values())].sort();
    const entry = places.find(p => byId.get(p)?.space?.kind === 'settlement') ?? places.find(p => LandModel.tract.test(p));
    if (!entry) { return undefined; }
    const ways = all.ways.flatMap(w => {
      const a = of.get(w.a), b = of.get(w.b);
      return a && b && a !== b ? [{ ...w, a, b }] : [];
    });
    const graph: PlaceGraph = { entry, places: places.map(id => ({ id, depth: 0 })), ways };
    const sides = new Map(HexBounds.of(m).flatMap(s => s.walk.map(l => [l.to, s.turn] as const)));
    return { of, at: HexLayout.lay(graph, new Map([...sides].filter(([id]) => of.has(id)))), deep,
      ways: new Map(ways.map(w => [w.id, w])), charted: this.charted(entry, ways) };
  }
  private static charted(entry: string, all: readonly GraphWay[]): Laid['charted'] {
    const drawn = all.filter(w => !w.opens).sort((a, b) => a.minutes - b.minutes), places = new Set([entry]);
    // Each place reached adds those one way on from it (a set gone through as it grows).
    for (const p of places) {
      for (const w of drawn) { if (w.a === p) { places.add(w.b); } else if (w.b === p) { places.add(w.a); } }
    }
    return { places, ways: drawn.filter(w => places.has(w.a)) };
  }
  // The rooms of a town that no other room of it opens on, come to from outside it: drawn as themselves. The stair
  // under the fallen stones, an hour and forty minutes from the town it is written in, had been drawn as the town, and
  // a company standing over it was told that its aim was there (careful-reader-v3-13, P102; OR-12766). Nor is a room
  // of it that only a longer way than a street opens on: the overturned cart, an hour and twenty minutes down the pay
  // road from the inn, had been "Here: Streamvillage" (careful-reader-v3-14, P101; OR-12961).
  private static apart(byId: Map<string, Entity>, rooms: PlaceGraph['places'], ways: PlaceGraph['ways']) {
    const town = new Map(rooms.map(p => [p.id, this.town(Spatial.ancestry(byId, p.id))]));
    const within = new Set(ways.flatMap(w => w.minutes <= this.street && town.get(w.a)
      && town.get(w.a) === town.get(w.b) ? [w.a, w.b] : []));
    const towns = new Set([...within].map(id => town.get(id)!));
    return new Set(ways.flatMap(w => [w.a, w.b])
      .filter(id => !within.has(id) && towns.has(town.get(id) ?? '') && town.get(id) !== id));
  }
  // The most minutes a way between two rooms of a town takes, and is a street of it.
  private static readonly street = 10;
  // The town a place is a room of, in no site of its own there.
  private static town(line: readonly Entity[]): string | undefined {
    return line.some(e => e.space!.kind === 'site') ? undefined : line.find(e => e.space!.kind === 'settlement')?.id;
  }
  // The place a room is drawn as: an open place of a site, itself; any other of a site's, the site; a town's, the town.
  private static as(byId: Map<string, Entity>, id: string): string {
    const line = Spatial.ancestry(byId, id), site = line.find(e => e.space!.kind === 'site');
    if (site) { return line[0]!.space!.shelter === 'outdoors' ? id : site.id; }
    return line.find(e => e.space!.kind === 'settlement')?.id ?? id;
  }
}
