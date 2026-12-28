import type { Glanced } from './glanced';
import { AimAdvances } from '../../src/presentation/aim-advances';
import { CompanyLodging } from '../../src/presentation/company-lodging';
import { Knowing } from '../../src/presentation/knowing';
import type { CampaignView } from '../../src/campaign-view';

export type Need = 'mending' | 'rest' | 'level' | 'sale' | 'owed';

// What a company come home wants of the town (OR-13283): somebody of it under three quarters of their hit points, or
// weary, or with a level to take, for all of which it sleeps; something carried that somebody would buy; and what
// somebody met there owes it. Read at every press between coming home and going down again: met, what it wanted and
// wants no more; unmet, what it went down again with.
export class TownNeeds {
  private readonly wanted = new Set<Need>();
  // The places of the town where something was owed the company, as each was last stood in.
  private readonly owing = new Set<string>();
  private now = new Set<Need>();
  read({ screen }: Glanced, campaign: CampaignView): void {
    const { party, expedition, place } = screen, able = party.filter(m => m.hp > 0);
    if (screen.paying?.length) { this.owing.add(place.id); } else { this.owing.delete(place.id); }
    const sale = Knowing.sales(campaign).some(s => 2 * s.coin >= AimAdvances.worthy);
    this.now = new Set([...able.some(m => m.hp * 4 < m.maxHp * 3) ? ['mending' as const] : [],
      ...expedition.weary ? ['rest' as const] : [], ...party.some(CompanyLodging.grown) ? ['level' as const] : [],
      ...sale ? ['sale' as const] : [], ...this.owing.size ? ['owed' as const] : []]);
    this.now.forEach(n => this.wanted.add(n));
  }
  get said(): { met: Need[]; unmet: Need[] } {
    return { met: [...this.wanted].filter(n => !this.now.has(n)), unmet: [...this.now] };
  }
}
