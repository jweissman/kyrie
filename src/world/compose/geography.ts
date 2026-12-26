import type { Entity, Module } from 'kyr-lang';
import type { Ledger, Provenance } from './ledger';

// A place of a region: what kind it is, the place it is within, and, where it is known by its look until a fact names
// it, that fact.
export interface RegionPlace { id: string; kind: string; parent?: string; namedBy?: string }
// One way between two places as it is gone, from the first to the second, with its watches; one gone both ways is two.
export type RegionWay = [from: string, to: string, ticks: number];
// A region's places and ways as values, whoever says them: a drawn country's writers (CountryPlaces), or an authored
// region's module as it is read (Geography.of). company: who comes into it, where that is known.
export interface RegionPlan { places: RegionPlace[]; ways: RegionWay[]; company?: string }
// A region as the assembler sees it: its installation id, its places and ways, what it exports (only exported places
// can be bound by kits) and the facts fixed of it in its manifest (a chokepoint, a landmark, the terrain).
export interface RegionSource extends RegionPlan {
  install: string; exports: Record<string, string>; commitments?: string[][];
}
type Edges = Map<string, { to: string; ticks: number }[]>;

// Reads a region's places and ways into the ledger: its settlements, wild country and sites, the rooms within them,
// the rooms on its roads, which rooms adjoin, and its ways, by which the hours between two of its places are reckoned
// when they are asked for (RegionWays). The same reading serves an authored region and a generated one.
export class Geography {
  static read(ledger: Ledger, region: RegionSource): void {
    const by: Provenance = { by: `region:${region.install}` }, { places } = region;
    const ref = new Map(Object.entries(region.exports)
      .map(([name, local]) => [local, Geography.id(region.install, name)]));
    // The company it declares; or, in a country made for whoever comes (its company a part installed after it:
    // ModuleExtension), the party it stands in for, where no company is known yet.
    const known = ledger.commitments.some(c => c.fact === 'company');
    const company = region.company ?? (!known && ref.get('party') ? 'party' : undefined);
    if (company && ref.get(company)) { ledger.commit('company', [ref.get(company)!], by); }
    for (const place of places) { this.area(ledger, { place, places, ref }, by); }
    const edges = this.edges(region.ways);
    this.roads(ledger, { places, ref, edges }, by);
    this.ways(ledger, { places, ref, edges });
    for (const [fact, ...args] of region.commitments ?? []) {
      ledger.commit(fact!, args.map(a => region.exports[a] ? Geography.id(region.install, a) : a),
        { ...by, why: 'fixed by its author' });
    }
  }
  // An exported area is a settlement, wild country or a site; an exported room is within the area above it.
  private static area(ledger: Ledger, at: { place: RegionPlace; places: RegionPlace[]; ref: Map<string, string> },
    by: Provenance) {
    const { place, places, ref } = at, id = ref.get(place.id);
    if (!id) { return; }
    const { kind } = place, naming = place.namedBy && ref.get(place.namedBy);
    // Known by its look until a fact names it: which fact, so a kit's word of it can say its name (see KitWord).
    if (naming) { ledger.commit('namedBy', [id, naming], by); }
    if (kind === 'region') { ledger.commit('region', [id], by); }
    if (kind === 'settlement') { ledger.commit('settlement', [id], by); }
    if (kind === 'wilderness') { ledger.commit('wilds', [id], by); }
    if (kind === 'site') { ledger.commit('site', [id, 'site'], by); }
    if (kind !== 'room') { return; }
    const area = this.owner(places, place);
    if (area && ref.get(area.id)) { ledger.commit('areaOf', [id, ref.get(area.id)!], by); }
  }
  // The settlement, wild country or site a room belongs to, through buildings and levels.
  // (by: the places by their ids, where a caller asks of many.)
  private static owner(places: RegionPlace[], place: RegionPlace, by?: Map<string, RegionPlace>):
    RegionPlace | undefined {
    let parent = this.place(places, place.parent, by);
    while (parent && !['settlement', 'wilderness', 'site'].includes(parent.kind)) {
      parent = this.place(places, parent.parent, by);
    }
    return parent;
  }
  private static place(places: RegionPlace[], id: string | undefined, by?: Map<string, RegionPlace>):
    RegionPlace | undefined {
    return by ? id === undefined ? undefined : by.get(id) : places.find(p => p.id === id);
  }
  // A ledger id for an exported entity, and the import reference that installs a module against it.
  static id(install: string, name: string): string { return `${install}__${name}`; }
  static ref(id: string): string { return id.replace('__', '.'); }
  // A region's module read for its places and ways. A way hidden from the company is still a way: what it knows is its
  // own affair, and the world is laid out the same either way.
  static of(module: Module): RegionPlan {
    const ticks = new Map(module.initial.filter(c => c.kind === 'set' && c.call.name === 'travelTime')
      .map(c => [c.call.args[0]!, c.kind === 'set' && c.value.kind === 'number' ? c.value.value : 1]));
    return { places: module.entities.flatMap(e => e.space ? [this.said(e)] : []),
      ways: module.initial.flatMap((c): RegionWay[] => {
        if (c.kind !== 'assert' || c.call.name !== 'connects') { return []; }
        const [way, from, to] = c.call.args as [string, string, string];
        return [[from, to, ticks.get(way) ?? 1]];
      }), ...module.company ? { company: module.company.id } : {} };
  }
  // A place's declaration as a place of a plan.
  static said({ id, space, alias }: Entity): RegionPlace {
    return { id, kind: space!.kind, ...space!.parent ? { parent: space!.parent } : {},
      ...alias ? { namedBy: alias.until } : {} };
  }
  private static edges(ways: readonly RegionWay[]): Edges {
    const edges: Edges = new Map();
    for (const [from, to, ticks] of ways) { edges.set(from, [...edges.get(from) ?? [], { to, ticks }]); }
    return edges;
  }
  // Rooms directly in wild country are waypoints on the roads; a settlement's square is its most connected open room.
  private static roads(ledger: Ledger, at: { places: RegionPlace[]; ref: Map<string, string>; edges: Edges },
    by: Provenance) {
    const { places, ref, edges } = at;
    for (const room of places.filter(p => p.kind === 'room' && ref.get(p.id))) {
      const parent = places.find(p => p.id === room.parent);
      if (parent?.kind === 'wilderness' && edges.get(room.id)?.length) { ledger.commit('waypoint', [ref.get(room.id)!], by); }
      for (const next of edges.get(room.id) ?? []) {
        if (ref.get(next.to)) { ledger.commit('adjacent', [ref.get(room.id)!, ref.get(next.to)!], by); }
      }
    }
    for (const town of places.filter(p => p.kind === 'settlement' && ref.get(p.id))) {
      const open = places.filter(p => p.kind === 'room' && p.parent === town.id && ref.get(p.id))
        .sort((a, b) => (edges.get(b.id)?.length ?? 0) - (edges.get(a.id)?.length ?? 0));
      if (open[0]) { ledger.commit('square', [ref.get(town.id)!, ref.get(open[0].id)!], by); }
    }
  }
  // Its rooms, each with what it is exported as and its area; its ways; and every place exported.
  private static ways(ledger: Ledger, at: { places: RegionPlace[]; ref: Map<string, string>; edges: Edges }) {
    const { places, ref, edges } = at, byId = new Map([...places].reverse().map(p => [p.id, p]));
    ledger.know({
      rooms: places.filter(p => p.kind === 'room')
        .map(r => [r.id, ref.get(r.id) ?? '', ref.get(this.owner(places, r, byId)?.id ?? '') ?? '']),
      ways: [...edges].flatMap(([from, on]) => on.map((e): [string, string, number] => [from, e.to, e.ticks])),
      exported: [...new Set(places.flatMap(p => ref.get(p.id) ?? []))] });
  }
}
