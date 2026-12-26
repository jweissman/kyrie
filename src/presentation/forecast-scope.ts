import type { ItemCatalog } from '../item-catalog';
import type { CreatureStore } from '../creature-store';
import type { Creature } from '../creature';
import type { Muster } from '../muster';
import type { EncounterParticipant } from '../model';
import type { Place, Reckoning, Sides } from './danger-sense';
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
  last?: { seen: string; ours: Creature[]; foes: Creature[]; place: Place; catalog: ItemCatalog; store: CreatureStore;
    muster: Muster; sides: Pick<EncounterParticipant, 'creatureId' | 'team'>[] } }
// A forecast written out to be kept with its game (a world made ahead: StartSnapshots), its whole key with it.
export interface WrittenForecast { canon: string; value: Reckoning }
// The forecasts kept for the game reckoned now, and for the last few reckoned beside it, each its own and never read in
// another. Two games open in one process, each reckoning ahead while its player reads, had each let go what the other
// had just played, and neither was ever done: a core at full load until the process ended (OR-11338, the specs that
// walk several lives).
export class ForecastScopes {
  static readonly open = 8;
  private readonly games = new Map<string, Scope>();
  now: Scope = ForecastScopes.fresh();
  // The game reckoned now, by its world and its life, and the rules it is reckoned by.
  within(game: string, rules: number): number {
    const owner = `${game}:${rules}`, was = this.now;
    if (was.owner === owner) { return rules; }
    // What was last said of each band, and foreseen of who stands before whom, is the game's now reckoned alone.
    const { causes, foreseen } = ForecastScopes.fresh(), kept = this.games.get(owner) ?? ForecastScopes.fresh(owner);
    this.now = Object.assign(kept, { game, foreseen, causes: was.game === game ? was.causes : causes });
    this.games.delete(owner); this.games.set(owner, kept);
    if (this.games.size > ForecastScopes.open) { this.games.delete(this.games.keys().next().value!); }
    return rules;
  }
  // The game reckoned now is begun, or taken up again: how its fights go is as it was, but what was last said of each
  // band was said to whoever played it before. A life begun on the same seed as the one before it in the same tab had
  // its forecasts change with no word why, for they had been said already, to the other.
  begun<T>(at: T): T { this.now.causes.clear(); this.now.foreseen.clear(); return at; }
  // What is reckoned of the fights of the game reckoned now, to be kept with it; and given back to it, in whatever
  // process it is taken up: the same fights by the same rules, which number them for themselves (the caller answers
  // for the rules being the same: StartSnapshots, by the content its key carries).
  written(): WrittenForecast[] { return this.now.reckoned.all(); }
  given(kept: readonly WrittenForecast[], rules: number): void {
    for (const { canon, value } of kept) {
      const key = ForecastKeys.read(canon, rules);
      this.now.reckoned.set(ForecastKeys.id(key), ForecastKeys.canonical(key), value);
    }
  }
  forget(): void { this.games.clear(); this.now = ForecastScopes.fresh(); }
  private static fresh(owner?: string): Scope {
    return { ...owner ? { owner } : {}, reckoned: new ForecastKept(200),
      verdicts: new ForecastKept(200), asked: new ForecastKept(200), doubted: new ForecastKept(200),
      under: new ForecastKept(200), tried: new ForecastKept(2000), foreseen: new Map(),
      braced: new ForecastKept(200), causes: new Map() };
  }
}
