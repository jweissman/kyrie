import type { CampaignView } from '../campaign-view';
import { InstalledBy } from '../installed-by';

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
}
