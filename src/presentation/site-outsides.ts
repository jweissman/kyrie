import { Spatial, type Call, type Entity, type World } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';
import { RegionIds } from '../region-ids';
import { OpenQuestion } from './open-question';

// A site's outsides: each place outside any site that a way joins to one of its rooms (the barrow's mound beside the
// wood), with the site it leads into. Read once for the ways of a world as they stand (the same list from one world
// to the next while no way is written): the glance had walked up from both ends of every way of the country for every
// act (OR-91: the leaf's largest part).
export class SiteOutsides {
  private static readonly read = new WeakMap<readonly Call[],
    { byId: Map<string, Entity>; outsides: Map<string, string> }>();
  static of(world: World, byId: Map<string, Entity>): Map<string, string> {
    const ways = world.related('connects'), had = this.read.get(ways);
    if (had?.byId === byId) { return had.outsides; }
    const outsides = new Map(ways.flatMap(r => [[r.args[1]!, r.args[2]!], [r.args[2]!, r.args[1]!]] as const)
      .flatMap(([a, b]) => {
        const site = this.siteOf(byId, b);
        return site && !this.siteOf(byId, a) ? [[a, site] as const] : [];
      }));
    this.read.set(ways, { byId, outsides });
    return outsides;
  }
  // The site a place is a room of, or stands outside of.
  static site(world: World, byId: Map<string, Entity>, place: string): string | undefined {
    return this.siteOf(byId, place) ?? this.of(world, byId).get(place);
  }
  // What a way from a place goes into (from; town: whether that lies in a settlement): the site its end is a room of.
  // A site's outside (the mound a barrow's door is in) is the way into it too: a place outside any site a way joins
  // to one of its rooms (the barrow's mound, beside the wood, had been only under Every way).
  // From a town's own ground, only a way down into a site under it: the Hall and the old stones on the hill, a walk
  // from the landing, had been led as "further in" ahead of the town's own people (Mission 20's outskirts).
  // From an adventure's way in, in the town's wild, the adventure (RegionIds.into).
  static entered(at: { world: World; byId: Map<string, Entity>; from: string; town: boolean },
    to: { id: string; underground?: boolean | undefined }): string | undefined {
    const { byId, from, town } = at, on = RegionIds.into(from, to.id);
    if (on || (town && !to.underground && !this.siteOf(byId, from))) { return on; }
    return this.siteOf(byId, to.id) ?? (town ? undefined : this.of(at.world, byId).get(to.id));
  }
  // Each way's ends, both ways round, from a room of a site to a place not in that site, in the ways' order: what an
  // aim's places reach out to from a site it names (Undertakings.places).
  private static readonly joined = new WeakMap<readonly Call[],
    { byId: Map<string, Entity>; joins: (readonly [string, string])[]; doors: ReadonlySet<string>;
      inner: ReadonlyMap<string, string[]>; outside: ReadonlyMap<string, ReadonlySet<string>> }>();
  static joins(world: World, byId: Map<string, Entity>): readonly (readonly [string, string])[] {
    return this.joining(world, byId).joins;
  }
  // The places outside any site that a way joins to a room of this one: every one of them, where `of` keeps for each
  // such place one site alone.
  static outside(world: World, byId: Map<string, Entity>, site: string): ReadonlySet<string> {
    return this.joining(world, byId).outside.get(site) ?? new Set();
  }
  // Whether a place of a site is a way into it: some way joins it to a place not in that site. Found once with the
  // joins, not by going through every way of the country for each room of each site in a town, at every page.
  static door(world: World, byId: Map<string, Entity>, id: string): boolean {
    return this.joining(world, byId).doors.has(id);
  }
  // Whether it is one that leads out of the site into no other.
  static outward({ world }: { world: World }, byId: Map<string, Entity>, id: string): boolean {
    const { doors, joins } = this.joining(world, byId);
    return doors.has(id) && joins.every(([from, to]) => from !== id || !this.siteOf(byId, to));
  }
  // Whether a room of a site can be come to from outside it through none but rooms that will do (clear), itself among
  // them, by the ways as they are built, whatever the company knows of them (Guarded.far). One no way comes to
  // at all is shut by nobody. Asked as far as each room is plain (OpenQuestion): it is so once a door is come to by
  // rooms that plainly will do, and not once none is, even by those that yet may.
  static open(at: { world: World; byId: Map<string, Entity> }, room: string, clear: (room: string) => OpenQuestion):
    OpenQuestion {
    const rooms = new Map<string, OpenQuestion>(), { doors, inner } = this.joining(at.world, at.byId);
    return new OpenQuestion(upto => {
      const seen = new Map<string, boolean>(), next = [{ id: room, by: true }];
      let kept = false;
      for (const { id, by } of next) {
        if (seen.has(id)) { continue; }
        const will = (rooms.get(id) ?? rooms.set(id, clear(id)).get(id)!).at(upto), plain = by && !!will;
        seen.set(id, plain);
        if (will === false) { kept = true; continue; }
        if (doors.has(id)) { return plain || undefined; }
        for (const to of inner.get(id) ?? []) { next.push({ id: to, by: plain }); }
      }
      return kept ? false : [...seen.values()].every(plain => plain) || undefined;
    });
  }
  // The rooms of a site in the order they are come to from one of them, itself first, by the ways as they are built.
  static *rooms(at: { world: World; byId: Map<string, Entity> }, from: string): Iterable<string> {
    const { inner } = this.joining(at.world, at.byId), seen = new Set([from]);
    for (const x of seen) {
      yield x;
      for (const next of inner.get(x) ?? []) { seen.add(next); }
    }
  }
  private static joining(world: World, byId: Map<string, Entity>) {
    const ways = world.related('connects'), had = this.joined.get(ways);
    if (had?.byId === byId) { return had; }
    const joins: (readonly [string, string])[] = [], inner = new Map<string, string[]>();
    const outside = new Map<string, Set<string>>();
    for (const [a, b] of ways.flatMap(r => [[r.args[1]!, r.args[2]!], [r.args[2]!, r.args[1]!]] as const)) {
      const site = this.siteOf(byId, a), to = this.siteOf(byId, b);
      if (!site) { continue; }
      if (to === site) { inner.set(a, [...inner.get(a) ?? [], b]); continue; }
      joins.push([a, b]);
      if (!to) { outside.set(site, (outside.get(site) ?? new Set()).add(b)); }
    }
    const now = { byId, joins, inner, outside, doors: new Set(joins.map(([a]) => a)) };
    this.joined.set(ways, now);
    return now;
  }
  // Indoors or under the ground, or within a building or a site (Itineraries.enclosed).
  static enclosed(byId: Map<string, Entity>, id: string): boolean {
    const space = byId.get(id)?.space;
    return !!space && (['indoors', 'underground'].includes(space.shelter ?? '') || (space.depth ?? 0) > 0
      || Spatial.ancestry(byId, id).some(e => e.id !== id && ['building', 'site'].includes(e.space?.kind ?? '')));
  }
  static siteOf(byId: Map<string, Entity>, id: string): string | undefined {
    return HexBoundary.siteOf(byId, id);
  }
  // Every place within a site, with its site, in the module's order: found once for a module's entities (an aim's
  // keeper looked for had walked up from every entity of the world, ten thousand of them, for every glance).
  private static readonly within = new WeakMap<readonly Entity[], { size: number; sited: [Entity, string][] }>();
  static sited(entities: readonly Entity[], byId: Map<string, Entity>): readonly (readonly [Entity, string])[] {
    const had = this.within.get(entities);
    if (had?.size === entities.length) { return had.sited; }
    const sited = entities.flatMap(e => {
      const site = e.space && this.siteOf(byId, e.id);
      return site ? [[e, site] as [Entity, string]] : [];
    });
    this.within.set(entities, { size: entities.length, sited });
    return sited;
  }
}
