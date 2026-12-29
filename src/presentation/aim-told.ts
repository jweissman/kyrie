import { type Entity, EntityIndex } from 'kyr-lang';
import type { AimLead } from './aim-lead';
import type { Stand } from './stand';
import { CompanyRecall } from './company-recall';
import { KnownWays } from './known-ways';
import type { PlayerRevision } from './player-revision';
import { SiteOutsides } from './site-outsides';

// An aim whose place is gone to from one the company has been told of, in the site it stands in: that one, though
// nobody has yet found the way on from it. joins: where each place's ways go (AimLeading.joins).
type Read = Pick<PlayerRevision, 'campaign'>;
interface From { stand: Stand; joins: ReadonlyMap<string, string[]> }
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
