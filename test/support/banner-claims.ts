import { EntityIndex, ObservationText } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { CompanyBed } from '../../src/presentation/company-bed';
import { Guarded } from '../../src/presentation/guarded';
import { SiteOutsides } from '../../src/presentation/site-outsides';
import { VisitedPlaces } from '../../src/presentation/visited-places';
import type { Glance } from '../../src/presentation/glance-types';

// What the banner claims of the world, held to the world's one answer for it (OR-10190, OR-10191; the impatient
// presser's first run, impatient-presser-v3-1), a walked check (ToldContract) and a spec's alike:
// - the care: never "no way to a bed or a healer is known from here" where someone here gives a dressing or a bed
//   (CompanyBed.here; P72: the shrine's priestess sold both, under Trade);
// - the seasoning: never "what is left of <a site> lies past … more hands, or more seasoning, first" (or a night under
//   a roof, for a level earned: AimGrown.first) where no room of it left to go to lies past dwellers the company
//   reckons could end it (Guarded.dreaded, the rows' own reckoning; P72-P79: said at the shrine of goblins the rows
//   reckoned should be won).
export class BannerClaims {
  static readonly none = /no way to a bed or a healer is known from here/;
  static readonly seasoning = new RegExp('^What is left of (.+) lies past more than (?:the company|you) can take as '
    + '(?:it stands|you stand): '
    + '(?:more hands, or more seasoning, first|a night under a roof first, for .+)\\.$');
  static breaches(campaign: Campaign, glance: Pick<Glance, 'continuance'> | undefined): string[] {
    const said = glance?.continuance?.said;
    if (!said) { return []; }
    return [...this.none.test(said) ? this.cared(campaign) : [], ...this.seasoned(campaign, said)];
  }
  private static cared(campaign: Campaign): string[] {
    const name = (id: string) => ObservationText.label(campaign.world, id).split(', ')[0]!;
    return CompanyBed.here(campaign).map(h => `said no bed or healer is known, where ${name(h.who)} here gives ${
      ObservationText.label(campaign.world, h.service)}`);
  }
  private static seasoned(campaign: Campaign, said: string): string[] {
    const named = this.seasoning.exec(said)?.[1];
    if (!named) { return []; }
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const site = campaign.module.entities.find(e => e.space?.kind === 'site' && e.name === named)?.id;
    if (!site) { return [`said ${named} wants more hands or seasoning, and there is no such site`]; }
    const been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    const left = campaign.module.entities.filter(e => !!e.space && !been.has(e.id)
      && SiteOutsides.siteOf(byId, e.id) === site);
    return left.some(e => Guarded.dreaded(campaign, e.id)) ? []
      : [`said ${named} wants more hands or seasoning, where nothing left of it is reckoned beyond the company`];
  }
}
