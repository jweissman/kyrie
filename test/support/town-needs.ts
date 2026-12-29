import type { Glanced } from './glanced';
import { CompanyLodging } from '../../src/presentation/company-lodging';
import { Laden } from '../../src/presentation/laden';
import type { CampaignView } from '../../src/campaign-view';
import { Owed } from '../../src/narrative/owed';

export type Need = 'mending' | 'rest' | 'level' | 'sale' | 'owed';

// What a company come home wants of the town (OR-13283): somebody of it under three quarters of their hit points, or
// weary, or with a level to take, for all of which it sleeps; something carried that somebody would buy; and what
// somebody met there owes it for a thing done. Read at every press between coming home and going down again, and after
// every act of looking about: met, what it wanted and wants no more; unmet, what it went down again with.
// A sale is by the page's own rule (Laden.worth): a small pouch that a mother had sewn, given in thanks and asked after
// by others, had been counted as goods unsold in two led lives (29 December).
// Owed is by the page's own rule too (Owed.due), so what pays and is left out of the count is named beside it: a job on
// offer, its first coin in hand, is no debt (two led lives had been red for a digger's four), and a debt that the rule
// took for an offer is seen there.
export class TownNeeds {
  private readonly wanted = new Set<Need>();
  // What pays the company in each place of the town, as it was last stood in: for a thing done, or on offer.
  private readonly paying = new Map<string, { owed: string[]; offers: string[] }>();
  private now = new Set<Need>();
  read({ screen }: Glanced, campaign: CampaignView): void {
    const { party, expedition, place, paying = [] } = screen, able = party.filter(m => m.hp > 0);
    const due = (topic: string) => Owed.due(campaign.module, topic);
    this.paying.set(place.id, { owed: paying.filter(due), offers: paying.filter(t => !due(t)) });
    const sale = Laden.worth(campaign).length > 0;
    this.now = new Set([...able.some(m => m.hp * 4 < m.maxHp * 3) ? ['mending' as const] : [],
      ...expedition.weary ? ['rest' as const] : [], ...party.some(CompanyLodging.grown) ? ['level' as const] : [],
      ...sale ? ['sale' as const] : [], ...this.all('owed').length ? ['owed' as const] : []]);
    this.now.forEach(n => this.wanted.add(n));
  }
  get said(): { met: Need[]; unmet: Need[]; offers?: string[] } {
    const offers = this.all('offers');
    return { met: [...this.wanted].filter(n => !this.now.has(n)), unmet: [...this.now],
      ...offers.length ? { offers } : {} };
  }
  private all(of: 'owed' | 'offers'): string[] { return [...this.paying.values()].flatMap(p => p[of]); }
}
