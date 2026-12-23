import { type Entity, type LandChart, type Module, EntityIndex, Spatial } from 'kyr-lang';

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
  private static readonly hexes = new WeakMap<Module, Map<string, string | undefined>>();
  private static readonly cells = new WeakMap<Module, Map<string, number | undefined>>();
  static hex(module: Module, id: string): string | undefined {
    return this.once(this.hexes, module, id, () => this.read(module, id));
  }
  private static once<T>(memo: WeakMap<Module, Map<string, T>>, module: Module, id: string, read: () => T): T {
    let known = memo.get(module);
    if (!known) { memo.set(module, known = new Map()); }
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
  private static readonly marked = new WeakMap<Module, Set<string>>();
  private static nowhere(module: Module, chart: LandChart, line: Entity[]): boolean {
    const [place, wild] = line;
    if (place?.space?.kind !== 'room' || wild?.space?.kind !== 'wilderness' || chart.places[place.id] !== undefined) {
      return false;
    }
    let marked = this.marked.get(module);
    if (!marked) {
      marked = new Set(module.entities.filter(e => e.space?.kind === 'room' && e.space.parent
        && chart.places[e.id] !== undefined).map(e => e.space!.parent!));
      this.marked.set(module, marked);
    }
    return marked.has(wild.id);
  }
  static offTrail(module: Module, id: string): boolean {
    const byId = EntityIndex.of(module.entities).byId;
    if (byId.get(id)?.space?.kind !== 'room') { return false; }
    const line = Spatial.ancestry(byId, id), land = line.findLast(e => e.space!.kind === 'region');
    const chart = land && module.charts?.[land.id];
    return !!chart && this.nowhere(module, chart, line);
  }
  static cell(module: Module, id: string): number | undefined {
    return this.once(this.cells, module, id, () => this.celled(module, id));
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
  private static readonly doors = new WeakMap<Module, Map<string, number>>();
  private static door(module: Module, site: string): number | undefined {
    let doors = this.doors.get(module);
    if (!doors) { this.doors.set(module, doors = this.opened(module)); }
    return doors.get(site);
  }
  private static opened(module: Module): Map<string, number> {
    const byId = EntityIndex.of(module.entities).byId, out = new Map<string, number>();
    for (const c of module.initial) {
      if (c.kind !== 'assert' || c.call.name !== 'connects') { continue; }
      const [, a, b] = c.call.args;
      for (const [inside, outside] of [[a!, b!], [b!, a!]] as const) {
        const site = this.siteOf(byId, inside);
        if (!site || out.has(site) || this.siteOf(byId, outside)) { continue; }
        const cell = this.cell(module, outside);
        if (cell !== undefined) { out.set(site, cell); }
      }
    }
    return out;
  }
  // The site a place is, or stands within: found once for each place of a module's (an index of them), by what holds
  // it. Every reader of the world's ways had walked up from both ends of each, some ten thousand walks for the ways of
  // the country and its adventures' heads (AdventureHeads).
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
