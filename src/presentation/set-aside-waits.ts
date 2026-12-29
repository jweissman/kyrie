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
  static said(campaign: CampaignView, screen: Pick<Screen, 'aims' | 'place'>): string | undefined {
    const id = this.latest(campaign, screen), aim = id && this.under(screen.aims!, id);
    return aim && AimSaid.waitsAside(aim.text, AimAside.kept(Undertakings.as(campaign, id), screen.place.id)?.said);
  }
  // That aim as the page lists it; none, where one is followed.
  static of(campaign: CampaignView, screen: Pick<Screen, 'aims'>): string | undefined {
    const id = this.latest(campaign, screen);
    return id && this.under(screen.aims!, id)!.id;
  }
  private static latest(campaign: CampaignView, { aims = [] }: Pick<Screen, 'aims'>): string | undefined {
    return aims.some(a => a.followed) ? undefined : campaign.setAside.findLast(a => this.under(aims, a));
  }
  // The aim the page says it under, where two are said as one.
  private static under(aims: NonNullable<Screen['aims']>, id: string) {
    return aims.find(a => a.id === id || a.folds?.includes(id));
  }
}
