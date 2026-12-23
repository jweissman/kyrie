import type { CampaignView } from '../campaign-view';
import type { Screen } from '../presentation/screen-types';

type Resource = { id: string; name: string; amount: number };

// The company's purse as every client says it: its coin, its rations and what else it holds, in the installed
// currency. A prince's is not counted (the wealth chart, OR-7451: "Prince should not have monetary constraints"):
// the world holds more than anything costs (Wealth.uncounted), and while the purse is of that order no client says
// the number.
export class ScreenPurse {
  // A purse of this order is a prince's: half the world's uncounted purse (src/world/wealth.ts, Wealth.uncounted, which
  // the screen may not import; test/features/world/the-purse-by-standing holds the two together).
  static readonly uncounted = 500_000;
  static of(campaign: CampaignView, resources: Resource[] | undefined): Screen['purse'] {
    return { coin: this.amount(resources, 'gold'), rations: this.amount(resources, 'rations'),
      other: (resources ?? []).filter(r => !['gold', 'rations'].includes(r.id) && r.amount > 0)
        .map(r => `${r.amount} ${r.name}`), ...this.currency(campaign),
      ...this.amount(resources, 'gold') >= this.uncounted ? { uncounted: true as const } : {} };
  }
  // The word for the company's money, where its campaign names its own (CanonInstall.named).
  private static currency(campaign: CampaignView): { currency?: string } {
    const word = campaign.module.entities.find(e => e.id === 'gold')?.name;
    return word && word !== 'coin' ? { currency: word } : {};
  }
  private static amount(resources: Resource[] | undefined, id: string): number {
    return resources?.find(r => r.id === id)?.amount ?? 0;
  }
}
