import { type Entity, EntityIndex } from 'kyr-lang';
import type { AimLead } from './aim-lead';
import type { Stand } from './stand';
import { CompanyRecall } from './company-recall';
import { KeptOff } from './kept-off';
import { KnownWays } from './known-ways';
import type { PlayerRevision } from './player-revision';
import { SiteOutsides } from './site-outsides';
import { Stranded } from './stranded';

// An aim whose place is gone to from one the company has been told of, in the site it stands in: that one, though
// nobody has yet found the way on from it. joins: where each place's ways go (AimLeading.joins).
type Read = Pick<PlayerRevision, 'campaign'>;
interface From { stand: Stand; joins: ReadonlyMap<string, readonly string[]> }
export class AimTold {
  // The same place of the site (of) before a way known that goes back out of it and is the longer: on the old ride,
  // the fallen stones half an hour up the slope, the gold had turned back to the church, whose crypt comes to the
  // stair under them an hour and more round (OR-13410).
  static sooner(read: Read, at: From, named: ReadonlySet<string>, aim: string):
    AimLead | undefined {
    const told = this.of(read, at, named, aim);
    const near = new Set(told?.next);
    return this.off(read, at.stand, near) < this.off(read, at.stand, named) ? told : undefined;
  }
  private static off({ campaign }: Read, stand: Stand, to: ReadonlySet<string>): number {
    return KnownWays.way(campaign, stand.here, id => to.has(id))?.minutes ?? Infinity;
  }
  // In a site, not at what it names nor with a way known to it, a place of the site that is gone to it from, told of
  // and not yet been to: before any other room not yet seen. For the lamp under the fallen stones, the stones on the
  // dead man's map, the gold had led from the woods' edge up to an old fold, the nearer of two ways unseen, and from
  // there back down (OR-12606). Never out of the site: it had led out of Ironkeep, the debt still to be paid from it,
  // to a village up the road, and a debtor past the hobs' hold.
  static of({ campaign }: Read, { stand, joins }: From, named: ReadonlySet<string>, aim: string):
    AimLead | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, stand.here);
    const recall = CompanyRecall.of(campaign);
    const from = new Set(!site ? [] : [...named].flatMap(id => joins.get(id) ?? [])
      .filter(id => !recall.been(id) && SiteOutsides.siteOf(byId, id) === site));
    const legs = from.size ? KnownWays.way(campaign, stand.here, id => from.has(id))?.legs : undefined;
    return legs && this.stays({ campaign }, site!, legs) ? { aim, source: 'toward', next: [legs.at(-1)!.to] } : undefined;
  }
  // In the open in a site, toward a place of it that the company was told of and that no way it knows comes to: the way
  // there as it was told, a stretch at a time (KnownWays.told). At the edge of the old woods, sent to the track that
  // leaves the charcoal-burners' clearing for the Corrow, the gold had gone out to the green and back to the edge, over
  // and over, the old ride to the clearing open beside it; and in other lives first to a field that nobody had named
  // (OR-13418). Never indoors or under the ground, where a room is come upon and is not told.
  static stretch({ campaign }: Read, here: string, place: string): string | undefined {
    const { byId } = EntityIndex.of(campaign.module.entities), site = this.wood(byId, here);
    const to = site && this.wood(byId, place) === site
      ? KnownWays.told(campaign, place, KeptOff.keeps({ campaign }))?.to : undefined;
    const legs = to && this.wood(byId, to) === site
      ? KnownWays.way(campaign, here, id => id === to, { able: true })?.legs : undefined;
    return legs && !Stranded.shuns(campaign, [here, ...legs.map(l => l.to)]) ? to : undefined;
  }
  // The site a place in the open lies in, as a wood is.
  private static wood(byId: Map<string, Entity>, id: string): string | undefined {
    return byId.get(id)?.space?.shelter === 'outdoors' ? SiteOutsides.siteOf(byId, id) : undefined;
  }
  // Whether a way stays in a site until it comes where it goes, or leaves it going down out of the open air: the stair
  // under the fallen stones is declared within the town, not the woods, yet the way down to it is no way back out (the
  // first level led on, as a monk, 1 December: at the stones the gold had lit nothing). Down from the open air into
  // the ground, never by a storey only some rooms declare: the stair's depth of four against the barrow's forecourt,
  // which declares none, had read the way back out of the barrow as down, and the gold went round (OR-2430).
  static stays({ campaign }: Read, site: string, legs: { from: string; to: string }[]): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId,
      out = legs.find(l => SiteOutsides.siteOf(byId, l.to) !== site);
    return !!legs.length && (!out || (!this.under(byId, out.from) && this.under(byId, out.to)));
  }
  private static under(byId: Map<string, Entity>, id: string): boolean {
    return byId.get(id)?.space?.shelter === 'underground';
  }
}
