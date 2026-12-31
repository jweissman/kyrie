import { WayNames } from './way-names';
import { WaysInto } from './ways-into';
import { Spatial, type Entity, type Module, type World, EntityIndex } from 'kyr-lang';
import type { SpatialScene } from './player-view';
import type { Act, ExitRow, Passage, PlaceRef, Transition } from './screen-types';
import { Ways } from '../process';
import { ModuleCanon } from '../campaign/module-canon';
import { Depth } from '../topology/depth';
import { Structures } from '../topology/structures';
import { HexBoundary } from '../hex-boundary';
import { HexBounds } from '../topology/hex-bounds';

export interface ExitActs { acts: Act[]; passage?: Passage; via?: string }
interface Known {
  destination: string; passage: Passage; via?: string; blocked?: string; name?: string; mode?: Transition;
  way?: string; hazard?: string; harm?: number; worst?: number; oneWay?: boolean; unmarked?: boolean; keyed?: boolean;
}

// Exits the party knows from its current place. Movement legality still comes only from the command list:
// this class adds orientation (transition scale, containing level/building) and an honest reason when a known
// way is unavailable. Route-based modules expose their passages through ordinary world relations.
export class Passages {
  constructor(private entities: Map<string, Entity>, private world: World, private actor: string) {}
  // Whether a journey set out on from here leaves the hex on its way: any place its legs come to stands in another hex
  // (HexBoundary), its end or a stop between. A walk about a town, or a site's way out, whose route runs over the
  // open country is a crossing like any other, and is the map's (the owner, 25 November: ways to another hex appear
  // only on the map; one act in a new life's first town had carried the company more than one hex).
  static leaves(module: Module, from: string, stops: readonly string[]): boolean {
    const here = HexBoundary.hex(module, from);
    return !!here && stops.some(id => { const at = HexBoundary.hex(module, id); return !!at && at !== here; });
  }
  // A destination marked so, where its way leaves the hex (Destination.crosses).
  static leaving<D extends { stops?: string[] }>(at: { module: Module; from: string }, d: D): D & { crosses?: true } {
    return Passages.leaves(at.module, at.from, d.stops ?? []) ? { ...d, crosses: true as const } : d;
  }
  private relations(name: string) { return this.world.related(name); }
  place(id: string): PlaceRef {
    const e = this.entities.get(id);
    const depth = Depth.of(this.entities, this.world.module, id), dungeon = Depth.level(this.world.module, id);
    return { id, name: e?.name ?? id, kind: e?.space?.kind ?? 'place',
      ...e?.space?.shelter === 'underground' ? { underground: true } : {},
      ...e?.space?.shelter === 'outdoors' ? { open: true } : {}, ...e?.space?.shelter === 'indoors' ? { indoors: true } : {},
      ...Structures.at(this.world.module, id) ? { planned: true as const } : {},
      ...depth ? { depth } : {}, ...dungeon ? { dungeon } : {} };
  }
  path(id: string): PlaceRef[] {
    return Spatial.ancestry(this.entities, id).reverse().map(e => ({ id: e.id, name: e.name, kind: e.space!.kind,
      ...this.village(e) ? { village: true } : {} }));
  }
  private village(e: Entity): boolean {
    return e.space!.kind === 'settlement' && this.relations('townSize')
      .some(r => r.args[0] === e.id && ['size_hamlet', 'size_village'].includes(r.args[1]!));
  }
  private within(id: string, kind: string): Entity | undefined {
    return Spatial.ancestry(this.entities, id).find(e => e.space?.kind === kind);
  }
  // The plane a place lies in. One its author set in no plane is in Imbar, as every country is: the road over a
  // march from a generated country (within Imbar) to Merrowdale (in no plane) is no more a planar threshold than the
  // road to Wrayford (within Imbar) is.
  private plane(id: string): string { return this.within(id, 'plane')?.id ?? ModuleCanon.imbar; }
  transition(origin: string, destination: string): Transition {
    const kinds = ['plane', 'region', 'settlement', 'wilderness'];
    if (this.plane(origin) !== this.plane(destination)) { return 'cross_plane'; }
    if (kinds.slice(1).some(k => this.within(origin, k)?.id !== this.within(destination, k)?.id)) { return 'travel'; }
    const from = this.within(origin, 'level'), to = this.within(destination, 'level');
    if (from && to && from.id !== to.id) { return this.deeper(from, to); }
    // Into somewhere of its own, by its name ("Into the Strongrooms"); within one, out of the light and into the
    // ground, and back: down to the cellar, up to the corn-store (NVR-18). Out of one and down, or up out of the ground
    // into one, the way goes as it goes (OR-1859): the stair between the fallen stones goes down out of the old woods,
    // and had been "Out to the stair under the fallen stones", the words the way up from below rightly says.
    const a = this.enclosures(origin), b = this.enclosures(destination);
    const [over, under] = [this.under(origin), this.under(destination)];
    if (b.some(id => !a.includes(id))) { return over && !under ? 'ascend' : 'enter'; }
    if (a.some(id => !b.includes(id))) { return this.depth(destination) > this.depth(origin) ? 'descend' : 'leave'; }
    // Underground, from one storey its author gives to another ("underground 2 down"): the vault under the undercroft.
    const [up, down] = [origin, destination].map(id => this.entities.get(id)?.space?.depth ?? 0);
    if (over && under && up && down && up !== down) { return down > up ? 'descend' : 'ascend'; }
    return over === under ? 'walk' : under ? 'descend' : 'ascend';
  }
  // Below ground, a later level of a site is deeper: down to it, or up from it; elsewhere (a tower's floors, an
  // authored house) a level is only another (NVR-18, NVR-20).
  private deeper(from: Entity, to: Entity): Transition {
    if (!this.under(from.id, true) || !this.under(to.id, true) || from.space?.parent !== to.space?.parent) { return 'level'; }
    const levels = [...this.entities.values()].filter(e => e.space?.kind === 'level' && e.space.parent === from.space?.parent);
    const [a, b] = [levels.indexOf(from), levels.indexOf(to)];
    return a < 0 || b < 0 ? 'level' : b > a ? 'descend' : 'ascend';
  }
  // How many storeys under the ground a place is (Depth): none above it.
  private depth(id: string): number { return Depth.of(this.entities, this.world.module, id) ?? 0; }
  // Whether a place is underground: a room by its shelter, a level by its rooms.
  private under(id: string, level = false): boolean {
    if (!level) { return this.entities.get(id)?.space?.shelter === 'underground'; }
    return [...this.entities.values()].some(e => e.space?.parent === id && e.space.shelter === 'underground');
  }
  // What a way goes into or out of: a building, a site, a floor of one; not a terrace of a town, walked onto.
  private enclosures(id: string): string[] {
    return Spatial.ancestry(this.entities, id).slice(1)
      .filter(e => ['building', 'site', 'level'].includes(e.space!.kind) && !Spatial.terrace(e, this.entities))
      .map(e => e.id);
  }
  scope(origin: string, destination: string, transition: Transition): string | undefined {
    if (transition === 'walk') { return undefined; }
    if (transition === 'level') { return this.within(destination, 'level')?.name; }
    if (transition === 'leave') {
      const parent = Spatial.ancestry(this.entities, destination)[1];
      return parent ? parent.name : undefined;
    }
    // A site entered from the place named for it (Lunalac from outside Lunalac) is not named again as where the way
    // goes: "Into Lunalac", from Lunalac, said nothing, and named the site before it was known (PD-04).
    // By the names the module gives them: the place may be shown by what it looks like until it is known.
    const crossed = this.crossed(origin, destination, transition);
    const own = EntityIndex.of(this.world.module.entities).byId;
    return crossed && own.get(crossed.id)?.name === own.get(origin)?.name ? undefined : crossed?.name;
  }
  // Entering, the outermost enclosure crossed (the tower, not the level inside it).
  private crossed(origin: string, destination: string, transition: Transition): Entity | undefined {
    const crossed = Spatial.ancestry(this.entities, destination).slice(1)
      .filter(e => !Spatial.ancestry(this.entities, origin).some(o => o.id === e.id));
    return transition === 'enter' ? crossed.at(-1) : crossed[0];
  }
  // Whether more ways than one lead into an enclosure from outside it (WaysInto), each from a place the company has
  // been in, or could step to from here (from): one out of a place it knows nothing of had told on itself in the row's
  // words ("Into the Stone Horn by the door", to one who knew of no other way), and had the story whose way it was
  // made before the first frame (OR-12160).
  private several(enclosure: string, from: ReadonlySet<string>): boolean {
    const connects = this.relations('connects'), index = EntityIndex.of(this.world.module.entities);
    if (new Set(WaysInto.of(connects, index, enclosure)).size < 2) { return false; }
    const ends = WaysInto.ends(connects), held = index.held(enclosure);
    const known = [...from].filter(id => !held.has(id)).flatMap(id => ends.get(id) ?? [])
      .filter(c => from.has(c.args[1]!) && !held.has(c.args[1]!) && held.has(c.args[2]!));
    return new Set(known.map(c => c.args[0])).size > 1;
  }
  private hurts({ harm, worst }: Pick<ExitRow, 'harm' | 'worst'>): Pick<ExitRow, 'harm' | 'worst'> {
    return harm ? { harm, ...worst ? { worst } : {} } : {};
  }
  private inside(id: string, enclosure: string): boolean {
    return Spatial.ancestry(this.entities, id).some(e => e.id === enclosure);
  }
  // The ways the company knows from here, as the passages are (see Ways), and the exits a spatial scene
  // offers. The relations ways were written with before passages (route, footway, gate, hazardPassage,
  // climbingPassage, informedPassage) are no module's any longer, and are not read (Mission 17, the architecture
  // review's H3: what the engine reads by name is its contract with the rules).
  private known(here: string, spatial?: SpatialScene): Known[] {
    const rows: Known[] = [];
    for (const w of new Ways(this.world, this.actor, this.entities).ways(here)) {
      const passage: Passage = w.status === 'guarded' ? 'guarded' : w.status === 'hazard' ? 'hazard'
        : w.status === 'needs' ? 'climb' : w.status === 'blocked' ? 'door' : 'open';
      rows.push({ destination: w.to, passage, way: w.name, ...(w.via ? { via: w.via } : {}),
        ...w.oneWay ? { oneWay: true } : {}, ...this.unmarked(w.passage) ? { unmarked: true } : {}, ...w.keyed ? { keyed: true } : {}, ...(w.status === 'hazard' ? { hazard: w.reason!, ...this.hurts(w) } : {}),
        ...(['blocked', 'guarded', 'needs'].includes(w.status) ? { blocked: w.reason! } : {}) });
    }
    for (const e of spatial?.exits ?? []) {
      const passage: Passage = e.barrier ? 'door' : 'open';
      rows.push({ destination: e.destination, passage, name: e.name, mode: e.mode as Transition,
        ...(e.barrier ? { via: e.barrier } : {}), ...(e.available ? {} : { blocked: e.reason ?? 'Unavailable.' }) });
    }
    return rows;
  }
  private unmarked(passage: string): boolean {
    return this.world.relates('unmarked') && this.world.related('unmarked', passage).length > 0;
  }
  exits(here: string, grouped: Map<string, ExitActs>, options: { spatial?: SpatialScene; visited: Set<string> }) {
    const merged = new Map<string, Known>();
    const rank: Passage[] = ['door', 'hidden', 'climb', 'hazard', 'guarded', 'open'];
    for (const k of this.known(here, options.spatial)) {
      const prior = merged.get(k.destination);
      if (!prior) { merged.set(k.destination, k); continue; }
      const preferred = !!prior.blocked !== !!k.blocked ? (prior.blocked ? k : prior) :
        rank.indexOf(k.passage) < rank.indexOf(prior.passage) ? k : prior;
      const other = preferred === prior ? k : prior;
      // Both ways barred: what bars each is said, so that the other way's want (a rope for the climb) is not lost.
      const both = preferred.blocked && other.blocked && other.blocked !== preferred.blocked
        ? { blocked: `${preferred.blocked} Or by ${other.way ?? 'another way'}: ${
          WayNames.clause(other.blocked, this.world.module.entities)}` } : {};
      merged.set(k.destination, { ...preferred, via: preferred.via ?? other.via, ...both });
    }
    for (const [destination, g] of grouped) {
      const prior = merged.get(destination);
      merged.set(destination, { destination, passage: g.passage ?? prior?.passage ?? 'open',
        ...(prior?.way ? { way: prior.way } : {}),
        ...(prior?.hazard ? { hazard: prior.hazard, ...this.hurts(prior) } : {}),
        ...(g.via ?? prior?.via ? { via: g.via ?? prior?.via } : {}), ...(prior?.name ? { name: prior.name } : {}),
        ...(prior?.mode ? { mode: prior.mode } : {}), ...(prior?.blocked ? { blocked: prior.blocked } : {}),
        ...prior?.oneWay ? { oneWay: true } : {}, ...prior?.unmarked ? { unmarked: true } : {},
        ...prior?.keyed ? { keyed: true } : {} });
    }
    const from = new Set([here, ...options.visited, ...merged.keys()]);
    return [...merged.values()].map(k => this.row(here, k, grouped.get(k.destination)?.acts ?? [],
      { visited: options.visited, from }))
      .sort((a, b) => Number(!!a.blocked) - Number(!!b.blocked) || Passages.order(a) - Passages.order(b)
        || a.destination.name.localeCompare(b.destination.name));
  }
  private row(here: string, k: Known, acts: Act[], { visited, from }: { visited: Set<string>; from: Set<string> }):
    ExitRow {
    const transition = k.mode && k.mode !== 'walk' ? k.mode : this.transition(here, k.destination);
    const scope = this.scope(here, k.destination, transition);
    // An enclosure entered by more than one way (the Strongrooms, through the black wall and up the drowned city's
    // drain) is entered by the way's own name.
    const entered = transition === 'enter' && k.way ? this.crossed(here, k.destination, transition) : undefined;
    const several = !!entered && this.several(entered.id, from);
    const area = Spatial.ancestry(this.entities, here).find(e => ['settlement', 'site'].includes(e.space!.kind));
    const local = !!area && Spatial.ancestry(this.entities, k.destination).some(e => e.id === area.id);
    const crosses = this.crosses(here, k.destination, transition);
    const cell = crosses ? this.cell(k.destination) : undefined;
    const out = HexBounds.cost(this.world.module, here, k.destination);
    const walk = out && { days: out.days, rations: out.rations, begins: out.begins, side: this.place(out.edge).name };
    return { id: `exit:${k.destination}`, kind: 'exit', name: k.name ?? this.place(k.destination).name,
      destination: this.place(k.destination), transition, passage: k.passage, ...local ? { local } : {},
      ...crosses ? { crosses, ...cell !== undefined ? { cell } : {} } : {},
      ...(scope ? { scope } : {}), ...(k.via ? { via: k.via } : {}),
      ...(acts.length && !k.blocked ? {} : { blocked: k.blocked ?? 'Not possible from here right now.' }),
      ...(k.way ? { way: k.way } : {}), ...(k.hazard ? { hazard: k.hazard, ...this.hurts(k) } : {}),
      ...several ? { several } : {},
      ...k.oneWay ? { oneWay: true } : {}, ...k.unmarked && !visited.has(k.destination) ? { unmarked: true } : {},
      ...k.keyed ? { keyed: true } : {},
      ...Ways.lurking(this.world, this.actor, here, k.destination) ? { lurks: true } : {},
      ...Ways.deeper(this.world, this.actor, here, k.destination) ? { deeper: true } : {}, ...walk ? { walk } : {},
      visited: visited.has(k.destination), acts };
  }
  // Whether a way goes from the hex of the country the company stands in to another (see HexBoundary): the map's to
  // take, and only the map's. A planar threshold is the map's too, on the page: it is no way about the place.
  private crosses(here: string, there: string, transition: Transition): boolean {
    return transition === 'cross_plane' || HexBoundary.crosses(this.world.module, here, there);
  }
  private cell(id: string): number | undefined { return HexBoundary.cell(this.world.module, id); }
  private static order(row: ExitRow): number {
    return ['walk', 'enter', 'leave', 'level', 'ascend', 'descend', 'travel', 'cross_plane'].indexOf(row.transition);
  }
}
