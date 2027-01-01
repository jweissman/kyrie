import type { Entity } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Itineraries } from './itinerary';
import { JourneyRows } from './journey-rows';
import { Onward } from './onward';
import type { Screen } from './screen-types';

// The aim's own walks (Onward) beside the screen's other journeys: last, but one the page has already, which is the
// aim's too. Not kept with the rest, since they are read of all the company remembers (Itineraries.aimed).
export class AimWalks {
  static beside<T extends Pick<Screen, 'around' | 'destinations'>>(campaign: CampaignView, names: Map<string, Entity>,
    shown: T): T {
    const walks = campaign.running ? Onward.walks(campaign, Itineraries.standing(campaign).at) : [];
    if (!walks.length) { return shown; }
    const { around = [], destinations = [] } = shown, aims = new Set(walks.map(w => w.id));
    const had = new Set([...destinations, ...around].map(d => d.id));
    const more = Itineraries.walked(campaign, walks.filter(w => !had.has(w.id))
      .map(w => ({ ...w, round: true as const })));
    return { ...shown, around: [...around.map(d => aims.has(d.id) ? { ...d, aim: true as const } : d),
      ...more.map(d => JourneyRows.named(d, names))] };
  }
}
