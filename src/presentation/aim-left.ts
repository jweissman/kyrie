import { EntityIndex, Spatial, type Objective } from 'kyr-lang';
import type { PlayerRevision } from './player-revision';
import { CompanyRecall } from './company-recall';
import { SiteOutsides } from './site-outsides';
import type { Stand } from './stand';
import { Processes } from '../process';

// Where all that is left of an aim is to be done, for a company in a site that has done its part there: with somebody,
// or to something, at a place the aim names outside, which it has been to. The bell rung in the pit, with the yard
// still to be told, it was led on into rooms not yet seen, or told that nothing here bore on its aim (OR-13941).
// Only where each part still wanting is so placed. One that is not (a bell not yet rung, which nobody has said where to
// find; fifty coin, which the hold may have) may have its business in the rooms, and they are the lead's (AimLeading).
export class AimLeft {
  static outside({ campaign }: Pick<PlayerRevision, 'campaign'>, stand: Stand, def: Objective,
    named: ReadonlySet<string>): string[] {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, stand.here);
    const { left, coin, searched, fetched } = Processes.of(campaign, def).waitsOn;
    if (!site || coin || searched.length || fetched.length) { return []; }
    const at = left.map(c => c.args.map(id => this.placed(campaign, id, { byId, site, named })).find(p => !!p));
    return at.every(p => !!p) ? [...new Set(at as string[])] : [];
  }
  // Where the company knows one the aim names to be, or what lies in a place it names, out of the site and been to.
  private static placed(campaign: PlayerRevision['campaign'], id: string, { byId, site, named }:
    { byId: Parameters<typeof SiteOutsides.siteOf>[0]; site: string; named: ReadonlySet<string> }): string | undefined {
    const at = CompanyRecall.where(campaign, id);
    return at && SiteOutsides.siteOf(byId, at) !== site && CompanyRecall.of(campaign).been(at)
      && (named.has(id) || Spatial.ancestry(byId, at).some(e => named.has(e.id))) ? at : undefined;
  }
}
