import { type Entity, type LandChart, type Module, EntityIndex, Spatial } from 'kyr-lang';
import { Initially } from './initially';

interface Found { hexes: Map<string, string | undefined>; cells: Map<string, number | undefined>;
  doors?: Map<string, number>; marked?: Set<string>; more: Map<string, { size: number; value: unknown }>;
  laid: { entities: number; facts: number; size: number } }

// Which hex of its country's land a place stands at, and whether a way from one place to another crosses from one hex
// to the next. One reading for the page, which leaves such a way to the map (see Passages), and for the campaign,
// which carries one out only as a leg of a journey set out on from the map (see Campaign.execute and Travel): the
// owner, 9 November, "the world map handles travel between hexes ... enforce this as a structural invariant", and the
// quest-intent and travel-contract review of that day, which found the rule kept by the page alone.
// It holds over a generated country's land, drawn in hexes of open country (its tracts) that the map crosses. An
// authored country's own map (the Long Man's road end and green, Sarn's fern plains) is its author's, its walks between
// its places its own; which of them are journeys is that author's to say, and is left to Mission 20 (holding every
// authored land to it at once had turned the walks of every authored adventure into refusals).
export class HexBoundary {
  // A hex is the cell of the land a place stands at: its own, or else its site's, its settlement's or its wild
  // country's. A road runs over many cells and stands at none: going onto it or off it is a journey too. A place on no
  // land drawn (a ship's deck, a house between the worlds) is on no hex, and going to it crosses none.
  // Read once for each place of a module: a module's places stand where they stand (each exit row of a new place had
  // walked every ancestry again, twice for a crossing: OR-145).
  // What is found of a module's land, kept with the module: each place's hex and cell as it is asked, and once for all
  // the cells its sites' ways in open onto (door) and its wild countries with landmarks of their own (nowhere).
  private static readonly lands = new WeakMap<Module, Found>();
  private static found(module: Module): Found {
    let found = this.lands.get(module);
    if (!found) { this.lands.set(module, found = { hexes: new Map(), cells: new Map(), more: new Map(),
      laid: { entities: 0, facts: 0, size: 0 } }); }
    return found;
  }
  // What else is worked out of a module's land, by name: once for the module, and again once it holds more (the sides
  // walked out to, HexBounds; a hex laid out, HexView).
  static kept<T>(module: Module, name: string, read: () => T): T {
    return this.until(module, name, this.size(module), read);
  }
  // What is worked out of a module's places and the ways between them, and of nothing else it holds (a plan, how deep
  // each place lies): again only once it holds more of those. A ware laid out or a report written, which move no room,
  // had every one of them worked out again, on most acts of a new life in its first town.
  static laid<T>(module: Module, name: string, read: () => T): T {
    return this.until(module, name, this.places(module), read);
  }
  private static until<T>(module: Module, name: string, size: number, read: () => T): T {
    const { more } = this.found(module), was = more.get(name);
    if (was?.size === size) { return was.value as T; }
    const value = read();
    more.set(name, { size, value });
    return value;
  }
  // How many places a module holds, and facts of the ways between them: counted on from where it was last counted.
  private static places(module: Module): number {
    const { laid } = this.found(module), { entities, initial } = module;
    if (entities.length < laid.entities || initial.length < laid.facts) {
      Object.assign(laid, { entities: 0, facts: 0, size: 0 });
    }
    for (; laid.entities < entities.length; laid.entities++) { if (entities[laid.entities]!.space) { laid.size++; } }
    for (; laid.facts < initial.length; laid.facts++) {
      if (HexBoundary.ways.has(initial[laid.facts]!.call.name)) { laid.size++; }
    }
    return laid.size;
  }
  private static readonly ways = new Set(['connects', 'passageKind', 'revealedBy', 'travelMinutes', 'travelTime']);
  // Whether it is worked out already, for the module as it now is.
  static holds(module: Module, name: string): boolean {
    return this.found(module).more.get(name)?.size === this.size(module);
  }
  private static size(module: Module): number { return module.entities.length + module.initial.length; }
  static hex(module: Module, id: string): string | undefined {
    return this.once(this.found(module).hexes, id, () => this.read(module, id));
  }
  private static once<T>(known: Map<string, T>, id: string, read: () => T): T {
    if (!known.has(id)) { known.set(id, read()); }
    return known.get(id) as T;
  }
  private static read(module: Module, id: string): string | undefined {
    const byId = EntityIndex.of(module.entities).byId, line = Spatial.ancestry(byId, id);
    const land = line.findLast(e => e.space!.kind === 'region');
    const chart = land ? this.land(module, land.id) : undefined, cell = this.cell(module, id);
    if (chart && this.nowhere(module, chart, line)) { return undefined; }
    if (chart && cell !== undefined) { return `${land!.id}:${cell}`; }
    const road = chart?.roads && line.find(e => chart.roads[e.id] !== undefined);
    return road ? `${land!.id}:road:${road.id}` : undefined;
  }
  // The lost of a wild country ("Lost is nowhere in particular: the place has no position on any chart", as
  // data/generation/wild/astray.kyrt has it): a room of a wild country whose landmarks the chart puts each at its own
  // cell, that the chart puts at none, stands at none. It had stood at the wild country's own cell, its edge's, so
  // that striking out across a wood and following the water out of it were each a crossing (TR-20).
  private static nowhere(module: Module, chart: LandChart, line: Entity[]): boolean {
    const [place, wild] = line;
    if (place?.space?.kind !== 'room' || wild?.space?.kind !== 'wilderness' || chart.places[place.id] !== undefined) {
      return false;
    }
    const found = this.found(module);
    found.marked ??= new Set(module.entities.filter(e => e.space?.kind === 'room' && e.space.parent
      && chart.places[e.id] !== undefined).map(e => e.space!.parent!));
    return found.marked.has(wild.id);
  }
  static offTrail(module: Module, id: string): boolean {
    const byId = EntityIndex.of(module.entities).byId;
    if (byId.get(id)?.space?.kind !== 'room') { return false; }
    const line = Spatial.ancestry(byId, id), land = line.findLast(e => e.space!.kind === 'region');
    const chart = land && module.charts?.[land.id];
    return !!chart && this.nowhere(module, chart, line);
  }
  static cell(module: Module, id: string): number | undefined {
    return this.once(this.found(module).cells, id, () => this.celled(module, id));
  }
  private static celled(module: Module, id: string): number | undefined {
    const line = Spatial.ancestry(EntityIndex.of(module.entities).byId, id);
    const land = line.findLast(e => e.space!.kind === 'region');
    const chart = land ? this.land(module, land.id) : undefined;
    return chart?.places ? line.map(e => chart.places[e.id] ?? (e.space!.kind === 'site' ? this.door(module, e.id)
      : undefined)).find(c => c !== undefined) : undefined;
  }
  // The cell a site the chart does not draw stands in: that of the place outside it its way in opens onto. A
  // toll-house's hall, and the hobs' cave behind it, had stood in the middle of their wild country, a hex from their
  // own doorstep, so the page left the way in to the map: a player invited in found no way in (Mission 20's cold play).
  private static door(module: Module, site: string): number | undefined {
    return this.doorways(module).get(site);
  }
  // The cell of every site's way in.
  static doorways(module: Module): ReadonlyMap<string, number> {
    return this.found(module).doors ??= this.opened(module);
  }
  // The cells every site's way in opens onto, read before a page asks for one (the engine, between frames): some
  // eleven thousand ways walked, which a new life's first way out of doors had paid for (OR-5350).
  static ready(module: Module): void { this.doorways(module); }
  private static opened(module: Module): Map<string, number> {
    const byId = EntityIndex.of(module.entities).byId, out = new Map<string, number>(), next: [string, string][] = [];
    for (const c of Initially.named(module, 'connects')) {
      if (c.kind !== 'assert') { continue; }
      const [, a, b] = c.call.args;
      for (const [inside, outside] of [[a!, b!], [b!, a!]] as const) {
        const site = this.siteOf(byId, inside), other = site && this.siteOf(byId, outside);
        if (site && other && other !== site) { next.push([site, other]); }
        if (!site || out.has(site) || other) { continue; }
        const cell = this.cell(module, outside);
        if (cell !== undefined) { out.set(site, cell); }
      }
    }
    return this.beside(module, out, next);
  }
  // A site gone into only out of another stands where that one does: the king-howe, gone into from the ring of stones
  // on the Long Ridge, had stood at the middle of its wild country, a hex from the ridge's own foot, and the map
  // offered there to set out for it, and knew no way, four times running (OR-11697).
  private static beside(module: Module, cells: Map<string, number>, next: readonly [string, string][]):
    Map<string, number> {
    for (let more = true; more;) {
      more = false;
      for (const [site, by] of next) {
        const cell = cells.has(site) ? undefined : this.drawn(module, by) ?? cells.get(by);
        if (cell !== undefined) { cells.set(site, cell); more = true; }
      }
    }
    return cells;
  }
  private static drawn(module: Module, id: string): number | undefined {
    return Object.values(module.charts ?? {}).map(c => c.places[id]).find(c => c !== undefined);
  }
  // The site a place is, or stands within: found once for each place of a module's (an index of them), by what holds
  // it. Every reader of the world's ways had walked up from both ends of each, some eleven thousand walks for the first
  // page of a restored game.
  private static readonly sites = new WeakMap<Map<string, Entity>, Map<string, string | undefined>>();
  static siteOf(byId: Map<string, Entity>, id: string): string | undefined {
    let sites = this.sites.get(byId);
    if (!sites) { this.sites.set(byId, sites = new Map()); }
    const up: string[] = [];
    let at = byId.get(id), site: string | undefined;
    while (at?.space && !sites.has(at.id)) {
      up.push(at.id); sites.set(at.id, undefined);
      if (at.space.kind === 'site') { site = at.id; break; }
      at = at.space.parent ? byId.get(at.space.parent) : undefined;
    }
    site ??= at?.space ? sites.get(at.id) : undefined;
    for (const place of up) { sites.set(place, site); }
    return site;
  }
  // A generated country's land: drawn with it, in tracts of open country.
  private static land(module: Module, region: string) {
    const chart = module.charts?.[region];
    return chart && Object.keys(chart.places).some(id => /__t\d+$/.test(id)) ? chart : undefined;
  }
  static crosses(module: Module, origin: string, destination: string): boolean {
    const a = this.hex(module, origin), b = this.hex(module, destination);
    return !!a && !!b && a !== b;
  }
}
