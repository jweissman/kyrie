import type { CampaignView } from '../campaign-view';
import { CampaignReading } from '../presentation/campaign-reading';
import { Knowing } from '../presentation/knowing';
import { ExploredPlaces } from './explored-places';

// How what stands out of doors is seen to stand, by whoever is anywhere in the same arena (ExploredPlaces.abroad), each
// by its name within its module: read from the world as it is, so that it is the same after a load and after a journey.
export class SeenAbroad {
  static of(campaign: CampaignView, place = Knowing.here(campaign) ?? ''): { abroad?: Record<string, string> } {
    const all = ExploredPlaces.abroad(place).flatMap(id => {
      const state = CampaignReading.state(campaign, id);
      return state ? [[ExploredPlaces.local(id), state]] : [];
    });
    return all.length ? { abroad: Object.fromEntries(all) as Record<string, string> } : {};
  }
}
