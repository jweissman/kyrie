import type { ItemCatalog } from '../item-catalog';
import type { CreatureStore } from '../creature-store';
import type { CampaignView } from '../campaign-view';
import type { Reckoning, Sides } from './danger-sense';
import type { Memo } from './forecast-cause';
import { ForecastKept } from './forecast-kept';
import { ForecastKeys } from './forecast-key';
import type { Trial } from './rehearsed';

// What one game's forecasts keep (OR-7320): made afresh when another game is reckoned (another world, or another life:
// its seed), so that nothing one game reckoned is read in another (campaign isolation). A copy of the game played
// beside it (a what-if: PlaySession.copy) is the same game, and reads what the game has made ahead.
// Its rules made anew as a story is installed in play let its forecasts go but not what was last said of each band
// (causes), the game's own: a band deadly before and slight after had been told with no word why (OR-10551).
export interface Scope { owner?: string; game?: string; reckoned: ForecastKept<Reckoning>;
  verdicts: ForecastKept<boolean>; asked: ForecastKept<boolean>; doubted: ForecastKept<boolean>;
  under: ForecastKept<Trial[]>; tried: ForecastKept<Trial>; foreseen: Map<string, Reckoning>;
  braced: ForecastKept<Sides>; causes: Map<string, Memo>;
  last?: { seen: string; catalog: ItemCatalog; store: CreatureStore } }
// The forecasts kept for the game reckoned now, and for the last few reckoned beside it, each its own and never read in
// another. Two games open in one process, each reckoning ahead while its player reads, had each let go what the other
// had just played, and neither was ever done: a core at full load until the process ended (OR-11338, the specs that
// walk several lives).
export class ForecastScopes {
  static readonly open = 8;
  private readonly games = new Map<string, Scope>();
  now: Scope = ForecastScopes.fresh();
  within(campaign: CampaignView): void {
    const game = JSON.stringify([campaign.module.id, campaign.readout.seed]), was = this.now;
    const owner = `${game}:${ForecastKeys.rules(campaign.catalog)}`;
    if (was.owner === owner) { return; }
    // What was last said of each band, and foreseen of who stands before whom, is the game's now reckoned alone.
    const { causes, foreseen } = ForecastScopes.fresh(), kept = this.games.get(owner) ?? ForecastScopes.fresh(owner);
    this.now = Object.assign(kept, { game, foreseen, causes: was.game === game ? was.causes : causes });
    this.games.delete(owner); this.games.set(owner, kept);
    if (this.games.size > ForecastScopes.open) { this.games.delete(this.games.keys().next().value!); }
  }
  forget(): void { this.games.clear(); this.now = ForecastScopes.fresh(); }
  private static fresh(owner?: string): Scope {
    return { ...owner ? { owner } : {}, reckoned: new ForecastKept(200),
      verdicts: new ForecastKept(200), asked: new ForecastKept(200), doubted: new ForecastKept(200),
      under: new ForecastKept(200), tried: new ForecastKept(2000), foreseen: new Map(),
      braced: new ForecastKept(200), causes: new Map() };
  }
}
