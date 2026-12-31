import type { CampaignEvent } from '../record';
import type { CampaignView } from '../campaign-view';
import { InstalledBy } from '../installed-by';
import { Processes } from '../process';
import { CompanySenses } from '../presentation/company-senses';

type Said = NonNullable<CampaignEvent['perceptions']>[number];
// A story begun by what was said to the company where a journey's leg came (OR-13852): the words that taught it a thing
// it had not known, by which it holds an aim from then on, of a story and not of the country's own errands. The smith
// had hailed a company led from the shop to the mine mouth, and somebody dying in the vault had spoken to it, and the
// journey went on by both: he was dead of being left before a page was shown.
export class StoryBegun {
  static among(campaign: CampaignView, event: Pick<CampaignEvent, 'perceptions'>, said: readonly Said[]): Said | undefined {
    const learned = new Set((event.perceptions ?? []).filter(p => p.kind === 'discovery').map(p => p.id));
    if (!learned.size) { return undefined; }
    return said.find(p => {
      const rule = CompanySenses.rule(campaign, p.id.split('@')[0]!);
      return !!rule?.teaches && learned.has(rule.teaches) && this.held(campaign, rule.id);
    });
  }
  private static held(campaign: CampaignView, rule: string): boolean {
    return Processes.taught(campaign, Processes.aims(campaign), id => id === rule)
      .some(o => (InstalledBy.of(o) ?? InstalledBy.country) !== InstalledBy.country);
  }
}
