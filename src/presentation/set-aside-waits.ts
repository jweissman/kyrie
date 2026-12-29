import type { CampaignView } from '../campaign-view';
import { AimAside } from './aim-aside';
import { AimSaid } from './aim-said';
import type { Screen } from './screen-types';
import { Undertakings } from './undertakings';

// The aim set aside for another, once that one is met and it is not gone back to, for it still waits (Pursuit.resume):
// that it waits, and for what (OR-13501). The delver brought home, the search for the sister was not taken up again,
// for a band stood at the foot of the stair; no row was gold for eight pages and nothing on them said why, though the
// reason was told as soon as she was followed again by hand. Read as if it were followed (Undertakings.as), by what
// keeps it (AimAside.kept).
export class SetAsideWaits {
  static said(campaign: CampaignView, { aims = [], place }: Pick<Screen, 'aims' | 'place'>): string | undefined {
    if (!campaign.setAside.length || aims.some(a => a.followed)) { return undefined; }
    const id = campaign.setAside.findLast(a => this.under(aims, a));
    return id && AimSaid.waitsAside(this.under(aims, id)!.text, AimAside.kept(Undertakings.as(campaign, id), place.id)?.said);
  }
  // The aim the page says it under, where two are said as one.
  private static under(aims: NonNullable<Screen['aims']>, id: string) {
    return aims.find(a => a.id === id || a.folds?.includes(id));
  }
}
