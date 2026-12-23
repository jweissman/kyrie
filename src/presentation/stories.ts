import type { CampaignView } from '../campaign-view';
import { InstalledBy } from '../installed-by';
import { RegionIds } from '../region-ids';

// A story: an adventure installed with an ending of its own (a chapter of the country's book), by its title; an aim
// is part of the story it was written in, and one written in no such adventure (a town's job off a notice, a
// commission) is one of the miscellaneous aims beside the stories (the owner, 18 November, OR-74: one notice read had
// made seven aims of one weight, the drove's own two among three jobs, and nothing said which was the adventure).
export interface Story { id: string; title: string }
export class Stories {
  static of(campaign: Pick<CampaignView, 'installations' | 'module'>, aim: string): Story | undefined {
    const by = InstalledBy.of(campaign.module.objectives?.find(o => o.id === aim));
    const m = campaign.installations.find(i => !i.head && i.chapter && i.id === by);
    return m && { id: m.id, title: m.name };
  }
  // The story a place is of, or at whose way in it is (RegionIds.door), by its installation; none in the country round.
  static at(campaign: Pick<CampaignView, 'installations'>, place: string): string | undefined {
    const id = RegionIds.door(place) ?? place.replace(/__.*$/, '');
    return campaign.installations.find(i => !i.head && i.chapter && i.id === id)?.id;
  }
}
