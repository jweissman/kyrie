import { Spatial, type Entity } from 'kyr-lang';
import type { Tree, Way } from './known-ways';

// A walk within a site, or out of it whole (out).
export interface SiteWalk { id: string; way: Way; out?: true }
// The walks inside a site (a barrow, a keep, the workings under a wood), as a town has its own: each room gone through
// already, further than a step, that is still open (a way on from it not yet taken, or into a room where a band would
// fall on the company), by ways open now and through rooms been to alone; and the way out of it whole, the compass's.
// A led life had walked back through rooms it had cleared one press at a time, half the ground it went over twice, with
// the way out of the workings on the page all along (OR-11318). Its rooms with nothing left in them are not listed, so
// that the walks say where the site is still open, and are few.
export class SiteWalks {
  // tree: the walks from here by the ways open now; on: where the ways known from a place go, those barred too; held:
  // who holds a room, beyond the company and having warned it off, which no walk goes through (Guarded.way).
  constructor(private readonly at: { byId: Map<string, Entity>; been: ReadonlySet<string>; tree: Tree;
    on: ReadonlyMap<string, readonly { to: string }[]>; falls: (place: string) => boolean;
    held: (place: string) => string | undefined }) {}
  // out: the way to the nearest place out of doors by the open ways, as the compass has it (Compass.out), if any.
  of(here: string, out?: Way): SiteWalk[] {
    const { been, tree } = this.at, site = this.site(here);
    if (!site) { return []; }
    const rooms = tree.order.flatMap(id => {
      const way = tree.best.get(id)!;
      return id !== here && way.legs.length > 1 && this.site(id) === site && way.legs.every(l => been.has(l.to))
        && (this.at.on.get(id) ?? []).some(w => !been.has(w.to) || this.at.falls(w.to))
        && !way.legs.some(l => this.at.held(l.to)) ? [{ id, way }] : [];
    });
    const to = out && out.legs.length > 1 ? out.legs.at(-1)!.to : undefined;
    return [...rooms, ...out && to && !this.holds(to, here) ? [{ id: to, way: out, out: true as const }] : []];
  }
  // Whether a place holds another: a hill with the barrow in it. A journey to it is over before it begins, from
  // anywhere within it (Travel.at), so that a walk out to it would go nowhere; it is gone to a step at a time.
  private holds(place: string, here: string): boolean {
    return Spatial.ancestry(this.at.byId, here).some(e => e.id === place && e.id !== here);
  }
  // The outermost site or building a place is a room of; none for a room of a town, nor the open country.
  private site(id: string): string | undefined {
    const held = Spatial.ancestry(this.at.byId, id).filter(e => e.id !== id);
    const town = held.findIndex(e => e.space?.kind === 'settlement');
    const under = (town < 0 ? held : held.slice(0, town)).filter(e => ['site', 'building'].includes(e.space?.kind ?? ''));
    return under.at(-1)?.id;
  }
}
