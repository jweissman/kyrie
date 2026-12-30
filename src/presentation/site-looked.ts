import { EntityIndex, type Entity } from 'kyr-lang';
import { Ways } from '../process';
import { AimSought } from './aim-sought';
import type { Aimed } from './aim-answer';
import { KnownWays } from './known-ways';
import type { PlayerRevision } from './player-revision';
import type { Screen } from './screen-types';
import { SiteOutsides } from './site-outsides';
import { VisitedPlaces } from './visited-places';

type Read = Pick<PlayerRevision, 'campaign'>;
// spent: the levels whose quiet rooms are left for last. down: whether this is the head of a stair not yet gone down.
export interface Left { byId: Map<string, Entity>; been: ReadonlySet<string>; marked: ReadonlySet<string>;
  spent: ReadonlySet<string | undefined>; down: boolean }

// Looking through a site for something no one has told the company the place of (SiteRest): which of its rooms come
// first, and what the row says of the way to one. In the gate-hall of the cisterns the makers' line of bronze ran on to
// the reading-room, and its row said "the way deeper"; the gold went to the master sluice, a dead end, and straight
// back (impatient-presser-v3-12, P30 to P31; OR-13521).
export class SiteLooked {
  // The rooms the makers' signs show as the way deeper (leadsDeeper), of those signs the company has stood before.
  static marked({ campaign: { world, module } }: Read, been: ReadonlySet<string>, site: string): ReadonlySet<string> {
    const { byId } = EntityIndex.of(module.entities);
    return new Set(Ways.shownDeeper(world, been).filter(to => SiteOutsides.siteOf(byId, to) === site));
  }
  // Whether a sign that the company has stood before shows a room of the site it is in as the way deeper.
  static shown({ campaign }: Read, here: string, room: string): boolean {
    const site = SiteOutsides.siteOf(EntityIndex.of(campaign.module.entities).byId, here);
    return !!site && this.marked({ campaign }, VisitedPlaces.of(campaign, campaign.playerActor ?? 'party'), site).has(room);
  }
  // Whether a way goes to a room left for last, no sign showing it. A quiet one of a level where a sign shows the way
  // deeper, or where a room that goes nowhere has been looked into; and, at the head of a stair not yet gone down, any
  // back the way the company came. At that stair the gold had gone back two rooms for the master sluice, frogs in it
  // that she should beat, and only from there down (returner rt-18, 29 December, P188 to P203).
  static last(left: Left, way: string[], manned: boolean): boolean {
    const room = way.at(-1)!;
    return !left.marked.has(room) && ((!manned && left.spent.has(AimSought.level(left.byId, room)))
      || (left.down && left.been.has(way[0]!)));
  }
  // What that is read from, at a place of the site.
  static at({ campaign }: Read, been: ReadonlySet<string>, here: string, site: string): Left {
    const { byId } = EntityIndex.of(campaign.module.entities), marked = this.marked({ campaign }, been, site);
    const inside = [...been].filter(id => SiteOutsides.siteOf(byId, id) === site);
    const ends = inside.filter(id => this.joined({ campaign }, id, site).size === 1);
    const spent = new Set([...marked, ...ends].map(id => AimSought.level(byId, id)));
    const down = KnownWays.stand(campaign, here).ways.some(w => !w.barred && !been.has(w.to)
      && SiteOutsides.siteOf(byId, w.to) === site && AimSought.level(byId, w.to) !== undefined
      && AimSought.level(byId, w.to) !== AimSought.level(byId, here));
    return { byId, been, marked, spent, down };
  }
  // The rooms of the site a room is joined to: a hidden way out to the open air goes to none.
  private static joined({ campaign }: Read, id: string, site: string): Set<string> {
    const { byId } = EntityIndex.of(campaign.module.entities), levelled = !!AimSought.level(byId, id);
    return new Set(Ways.from(campaign, id).map(w => w.to)
      .filter(to => SiteOutsides.siteOf(byId, to) === site && (!levelled || !!AimSought.level(byId, to))));
  }
  static readonly said = 'somewhere you have not been';
  // The gold on into a room not yet seen, its row saying that it is gone to only to be looked into; none where the row
  // says that it is the way deeper.
  static noted(screen: Screen, led: Aimed): Aimed {
    const on = new Set(screen.exits.filter(e => !e.visited && !e.deeper).map(e => e.id));
    return { ...led, acts: led.acts.map(a => a.continues && a.exit && on.has(a.exit) && (!a.note || a.aimSaid)
      ? { ...a, note: this.said } : a) };
  }
}
