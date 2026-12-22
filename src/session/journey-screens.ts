import type { CampaignView } from '../campaign-view';
import type { Screen } from '../presentation/screen-types';
import { Itineraries } from '../presentation/itinerary';
import { ScreenModel } from '../ui/screen-model';
import { StepPage, type Moment } from './step-page';

// A journey's screens, each kept for the world and log it was built of (Journey.moment): a step reads the page to find
// its choice, and again to tell what came of it, and a wait reads it up to three times; the page is the same until
// either changes. The whole screen, where a step's page or a reader asks it; else the rows alone, to find a step's
// choice (ScreenModel.rows, OR-9567).
export class JourneyScreens {
  private built?: { moment: Moment; screen: Screen };
  private bare?: { moment: Moment; screen: Screen };
  constructor(private readonly journey: { readonly campaign: CampaignView; moment(): Moment }) {}
  whole(): Screen {
    const now = this.journey.moment(), b = this.built, campaign = this.journey.campaign;
    if (b && StepPage.same(b.moment, now)) { return b.screen; }
    // Charted (the map's journeys laid, Itineraries.charted): a journey is played as the page plays it, its map at
    // hand, where an ordinary turn's screen lays only the aim's journey (routes on demand, OR-633).
    const screen = Itineraries.charted(campaign, ScreenModel.build(campaign));
    this.built = { moment: now, screen };
    return screen;
  }
  // The rows for the world as it stands: the whole screen's where it is built, else the rows alone.
  rows(): Screen {
    const now = this.journey.moment(), b = this.built, r = this.bare;
    if (b && StepPage.same(b.moment, now)) { return b.screen; }
    if (r && StepPage.same(r.moment, now)) { return r.screen; }
    const screen = ScreenModel.rows(this.journey.campaign);
    this.bare = { moment: now, screen };
    return screen;
  }
}
