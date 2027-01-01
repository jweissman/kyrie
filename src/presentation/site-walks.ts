import { EntityIndex, Spatial, type Entity } from 'kyr-lang';
import { Guarded } from './guarded';
import { KnownWays, type Tree, type Way } from './known-ways';
import type { PlayerRevision } from './player-revision';
import { VisitedPlaces } from './visited-places';

// A walk within a site, or out of it whole (out); or one that is no row but where the gold goes by it (round). aim: the
// aim's own, over whatever ground (Onward); down: one that goes down under the ground.
export interface SiteWalk { id: string; way: Way; out?: true; round?: true; aim?: true; down?: true }
// The walks inside a site (a barrow, a keep, the workings under a wood), as a town has its own: each room gone through
// already, further than a step, that is still open (a way on from it not yet taken, or into a room where a band would
// fall on the company), by ways open now and through rooms been to alone; and the way out of it whole, the compass's.
// A led life had walked back through rooms it had cleared one press at a time, half the ground it went over twice, with
// the way out of the workings on the page all along (OR-11318). Its rooms with nothing left in them are not listed, so
// that the walks say where the site is still open, and are few. They are walks all the same where the aim's gold goes
// by them, or a need's, and no row else (round, as a village's houses are: TownRooms.walks); and so is the ground under
// a town, its cellars and the doors of the sites beneath it, from above and from below. Of 477 moves that sixteen led
// lives made back over their own ground, 345 were rooms gone straight through, a press each: the church's crypt, the
// bone-house, the vault and the stair, down and up again, every time (OR-13449).
export class SiteWalks {
  // tree: the walks from here by the ways open now; on: where the ways known from a place go, those barred too; held:
  // who holds a room, beyond the company and having warned it off, which no walk goes through (Guarded.way).
  constructor(private readonly at: { byId: Map<string, Entity>; been: ReadonlySet<string>; tree: Tree;
    on: ReadonlyMap<string, readonly { to: string }[]>; falls: (place: string) => boolean;
    held: (place: string) => string | undefined }) {}
  static at(campaign: PlayerRevision['campaign'], here: string): SiteWalks {
    const { byId } = EntityIndex.of(campaign.module.entities);
    return new SiteWalks({ byId, been: VisitedPlaces.of(campaign, campaign.playerActor!),
      tree: KnownWays.tree(campaign, here, { clear: true, back: true }),
      on: KnownWays.graph(campaign, false, false, true),
      falls: Guarded.fallOn.bind(Guarded, campaign), held: Guarded.beyond.bind(Guarded, campaign) });
  }
  // out: the way to the nearest place out of doors by the open ways, as the compass has it (Compass.out), if any: it is
  // walked whole from under a town too, of whose cellars no site is made. Up from the barrow by the church's crypt the
  // way home was one walk as far as the vault, and three rooms more, one press each (OR-13449).
  of(here: string, out?: Way): SiteWalk[] {
    const { been, tree } = this.at, site = this.site(here);
    const rooms = !site ? [] : tree.order.flatMap(id => {
      const way = tree.best.get(id)!;
      return id !== here && way.legs.length > 1 && this.site(id) === site && way.legs.every(l => been.has(l.to))
        && (this.at.on.get(id) ?? []).some(w => !been.has(w.to) || this.at.falls(w.to))
        && !way.legs.some(l => this.at.held(l.to)) ? [{ id, way }] : [];
    });
    // From a cellar under a town, which is no site, never past one who holds a room of it.
    const barred = !site && !!out?.legs.some(l => this.at.held(l.to));
    const to = out && !barred && out.legs.length > 1 ? out.legs.at(-1)!.to : undefined;
    const walks = [...rooms, ...out && to && !this.holds(to, here) ? [{ id: to, way: out, out: true as const }] : []];
    return [...walks, ...this.under(here, new Set(walks.map(w => w.id)))];
  }
  // The other rooms gone through already, for the gold alone: those of the same site, and those under the same town but
  // a site's own, its doors excepted.
  under(here: string, had: ReadonlySet<string> = new Set()): SiteWalk[] {
    const { byId, been, tree } = this.at, site = this.site(here), town = this.town(here);
    return tree.order.flatMap(id => {
      const way = tree.best.get(id)!, of = this.site(id);
      return id !== here && !had.has(id) && way.legs.length > 1 && byId.get(id)?.space?.shelter === 'underground'
        && (of && of === site || (!!town && town === this.town(id) && (!of || this.door(id, of))))
        && way.legs.every(l => been.has(l.to) && !this.at.held(l.to)) ? [{ id, way, round: true as const }] : [];
    });
  }
  // Whether a known way joins a room of a site to a place not in it.
  private door(room: string, site: string): boolean {
    return (this.at.on.get(room) ?? []).some(w => this.site(w.to) !== site);
  }
  private town(id: string): string | undefined {
    return Spatial.ancestry(this.at.byId, id).find(e => e.space?.kind === 'settlement')?.id;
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
