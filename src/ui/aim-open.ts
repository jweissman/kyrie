import type { Campaign } from '../campaign/campaign';
import { Narrator } from '../presentation/narrator';
import { ScreenModel } from './screen-model';

// Moved out of Undertakings (src/presentation), since it builds the screen and the presentation is beneath the screen
// model (OR-7215): the session passes it to Undertakings.resume.
export class AimOpen {
  // Whether an aim, were it followed now, has a step the page would lead with: not one the page would say is beyond the
  // company where it stands (a keeper reckoned beyond it, a door it has nothing to open: the glance's frontier with its
  // need). Read with the aim followed for the reading only, and put back as it was (see Undertakings.resume). It reads
  // the page, as the page would lead; it was Travel's (Travel.open), and a journey now builds no page
  // (ArrivalAttention).
  static open(campaign: Campaign, id: string): boolean {
    const current = campaign.tickState.current, kept = current.following;
    current.following = { id, chosen: true };
    try {
      const stands = Narrator.leaf(campaign, ScreenModel.build(campaign)).glance?.continuance;
      return !(stands?.kind === 'frontier' && !!stands.need);
    } finally {
      if (kept) { current.following = kept; } else { delete current.following; }
    }
  }
}
