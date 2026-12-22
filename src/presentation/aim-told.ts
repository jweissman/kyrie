import type { CampaignView } from '../campaign-view';
import { EntityIndex } from 'kyr-lang';
import type { AimLead } from './aim-lead';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { KnownWays } from './known-ways';
import { Passages } from './passages';
import { PlayerRevision } from './player-revision';
import { SiteOutsides } from './site-outsides';
import { Stakes } from './stakes';
import { Undertakings } from './undertakings';

// The way toward a place the aim followed names that no way the company knows comes to (OR-10378): whoever told of the
// place told how it is gone to, and the company finds each stretch of it as it comes to it. Work taken in the barrow's
// back-stone, the stair under the fallen stones not yet been down, had led nowhere: at every place above ground the
// page said that nothing bore on the aim, in fourteen lives of twenty, for more than half their turns after.
// Told one step at a time, never the whole way (KnownWays.told), nor off the hex, which is the map's.
export class AimTold {
  // Where the lead's step lies: where the company knows it to be, else where the aim's words say it is found
  // (CompanySenses.toldAt), else the first place they name, never seen ("Tell the reeve at {town}": Stakes.addresses).
  static places(campaign: CampaignView, lead: AimLead): string[] {
    const aim = Undertakings.held(campaign).find(o => o.id === lead.aim);
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const said = aim && [...Stakes.said(campaign, aim)].find(p => byId.get(p)?.space);
    return lead.next.map(id => CompanyRecall.where(campaign, id)
      ?? (aim && CompanySenses.toldAt(campaign, aim, id)) ?? said ?? id);
  }
  // The first step, by the ways the company knows, toward the nearest place on the way there that it has not been to;
  // none where a way it knows goes there, or into the site it lies in (AimLeading.mouth), or in that site already.
  // Of the places themselves alone: where someone it names keeps, only their words told ("at Reedbridge"), is led
  // toward only by a journey the company knows (AimRoute.holding; the knowledge boundary, OR-880).
  static first(campaign: CampaignView, here: string, named: readonly string[]): string | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, places = named.filter(id => byId.get(id)?.space);
    // Read once for each of the player's revisions (the glance, the lead and what is spent each ask it).
    return PlayerRevision.of(campaign).reading(`aim told|${here}|${places.join(',')}`, () => {
      for (const place of places) {
        const next = this.unknown(campaign, here, place) ? KnownWays.told(campaign, place) : undefined;
        const step = next && KnownWays.first(campaign, here, id => id === next, { able: true });
        if (step) { return step; }
      }
      return undefined;
    });
  }
  // Whether a place is one no way the company knows from here comes to, nor into the site it lies in.
  static unknown(campaign: CampaignView, here: string, place: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, space = byId.get(place)?.space;
    if (!['room', 'site', 'level', 'settlement'].includes(space?.kind ?? '') || place === here) { return false; }
    const site = SiteOutsides.siteOf(byId, place), mine = SiteOutsides.siteOf(byId, here);
    if ((site && site === mine) || Passages.leaves(campaign.module, here, [place])) { return false; }
    return !KnownWays.way(campaign, here, id => KnownWays.within(byId, id, place)
      || (!!site && SiteOutsides.siteOf(byId, id) === site), { barred: true });
  }
}
