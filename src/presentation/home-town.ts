import { EntityIndex, Spatial, type Entity } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { ContestedOpening } from '../process';
import { CompanyRecall } from './company-recall';
import { Knowing } from './knowing';
import { VisitedPlaces } from './visited-places';

// The town a company goes home to: the first, where the notice on the well-post is, a healer, a shrine's pallet and an
// inn, where it has seen it (OR-881).
export class HomeTown {
  // been: else the first town the company has been in (s0's first town has no well-post by that name).
  static of(campaign: CampaignView, been = true): string | undefined {
    const posts = [...Knowing.postedLeads(campaign)].map(post => CompanyRecall.where(campaign, post));
    return this.first(campaign, posts)
      ?? (been ? this.first(campaign, VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')) : undefined);
  }
  private static first(campaign: CampaignView, places: Iterable<string | undefined>): string | undefined {
    const { byId } = EntityIndex.of(campaign.module.entities);
    return [...places].flatMap(id => (id && CompanyRecall.town(byId, id)) || [])[0];
  }
  // Whether a place is of the town the way out leads toward, a site's way out too (Glance.outward): of the first town,
  // before any other, else of any settlement; on the ground, not under it; and of the town, not of a site about it
  // (OR-8094: the root cellar of the glasshouse in the old woods had stood for the town on seed owner10); nor a room of
  // it held against the company, whose way to a healer from the mill's own grinding floor was "not known", standing in
  // the town already (OR-11082).
  static rooms(campaign: CampaignView): (id: string) => boolean {
    const { byId } = EntityIndex.of(campaign.module.entities), held = ContestedOpening.rooms(campaign);
    return this.has.bind(this, { byId, held, home: this.of(campaign, false) });
  }
  private static has({ byId, held, home }:
    { byId: Map<string, Entity>; held: ReadonlySet<string>; home: string | undefined }, id: string): boolean {
    if (held.has(id)) { return false; }
    const line = Spatial.ancestry(byId, id), space = byId.get(id)?.space;
    const at = line.findIndex(e => home ? e.id === home : e.space?.kind === 'settlement');
    return space?.shelter !== 'underground' && !space?.depth && at >= 0 && !line.slice(0, at).some(e => e.space?.kind === 'site');
  }
}
