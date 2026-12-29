import { Owed } from '../narrative/owed';
import { CompanyRecall } from './company-recall';
import type { GlancePage } from './glance-page';
import { Laden } from './laden';
import { Undertakings } from './undertakings';

// Coin owed to the company in the town it stands in, for a thing done: where whoever pays it is, and how much.
export interface Debt { at: string; coin: number }

// The way to whoever owes the company coin says so, in a payoff's colour, as the way to a buyer does (Laden). A company
// home from under the stones, its work for the healer done, had stood on the green with "To Arannis's house" among the
// ways and nothing to say that eleven coin were waiting there (OR-12256). Known from the company's own aims (its
// notes had said it: "11 coin are owed"), and nothing else: thanks it has not been promised are not told beforehand.
// None of the aim followed, whose way is gold already; and only what is an errand off across the town.
export class Debts {
  static of({ campaign, screen }: Pick<GlancePage, 'campaign' | 'screen'>): Debt | undefined {
    if (!screen.path.some(p => p.kind === 'settlement')) { return undefined; }
    const followed = Undertakings.followed(campaign)?.id, near = Laden.about(screen), at = new Map<string, number>();
    const others = Undertakings.held(campaign).filter(o => o.id !== followed);
    for (const { who, coin } of Owed.debts(campaign.module, others)) {
      const place = CompanyRecall.where(campaign, who);
      if (place && place !== screen.place.id && near.includes(place)) { at.set(place, (at.get(place) ?? 0) + coin); }
    }
    const [first] = [...at].toSorted((a, b) => near.indexOf(a[0]) - near.indexOf(b[0]));
    return first && { at: first[0], coin: first[1] };
  }
  static label(label: string, { coin }: Debt): string { return `${label}, to claim ${coin} coin`; }
}
