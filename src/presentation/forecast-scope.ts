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
import { Weighed } from './weighed';

// What one game's forecasts keep (OR-7320): made afresh when another game is reckoned (another world, or another life:
// its seed), so that nothing one game reckoned is read in another (campaign isolation). A copy of the game played
// beside it (a what-if: PlaySession.copy) is the same game, and reads what the game has made ahead.
// Its rules made anew as a story is installed in play let its forecasts go but not what was last said of each band
// (causes), the game's own: a band deadly before and slight after had been told with no word why (OR-10551).
export interface Scope { owner?: string; game?: string; reckoned: ForecastKept<Reckoning>;
  beyond: ForecastKept<boolean>; asks: ForecastKept<boolean>; doubted: ForecastKept<boolean>;
  outclassed: ForecastKept<boolean>;
  fells: ForecastKept<boolean>; tried: ForecastKept<Trial>; foreseen: Map<string, Reckoning>;
  braced: ForecastKept<Sides>; causes: Map<string, Memo>; weighed: Weighed;
  last?: { seen: string; ours: Creature[]; foes: Creature[]; place: Place; catalog: ItemCatalog; store: CreatureStore;
    muster: Muster; sides: Pick<EncounterParticipant, 'creatureId' | 'team'>[] } }
// What was reckoned of a fight, written out to be kept with its game (a world made ahead: StartSnapshots), its whole
// key with it: a forecast, or a verdict on it (of).
export interface WrittenForecast { of: string; canon: string; value: unknown }
// The forecasts kept for the game reckoned now, and for the last few reckoned beside it, each its own and never read in
// another. Two games open in one process, each reckoning ahead while its player reads, had each let go what the other
// had just played, and neither was ever done: a core at full load until the process ended (OR-11338, the specs that
// walk several lives).
export class ForecastScopes {
  static readonly open = 8;
  private readonly games = new Map<string, Scope>();
  // What was last said of each band, by game: whatever rules it is played by, and whatever is reckoned beside it.
  private readonly said = new Map<string, Scope['causes']>();
  now: Scope = ForecastScopes.fresh();
  // The game reckoned now, by its world and its life, and the rules it is reckoned by.
  within(game: string, rules: number): number {
    const owner = `${game}:${rules}`;
    if (this.now.owner === owner) { return rules; }
    // Who stands before whom, foreseen, is read of the game now reckoned alone; what was last said of each band is the
    // game's own, there again when it is turned back to: another reckoning ahead in the same process had taken it, and
    // wolves went from grave to hard with no word why (the experience gate's walk of the gold, OR-11681).
    const { causes, foreseen } = ForecastScopes.fresh(), kept = this.games.get(owner) ?? ForecastScopes.fresh(owner);
    this.now = Object.assign(kept, { game, foreseen, causes: this.said.get(game) ?? causes });
    ForecastScopes.keep(this.games, owner, kept); ForecastScopes.keep(this.said, game, this.now.causes);
    return rules;
  }
  private static keep<T>(of: Map<string, T>, key: string, value: T): void {
    of.delete(key); of.set(key, value);
    if (of.size > ForecastScopes.open) { of.delete(of.keys().next().value!); }
  }
  // The game reckoned now is begun, or taken up again: how its fights go is as it was, but what was last said of each
  // band was said to whoever played it before. A life begun on the same seed as the one before it in the same tab had
  // its forecasts change with no word why, for they had been said already, to the other.
  begun<T>(at: T): T { this.now.causes.clear(); this.now.foreseen.clear(); return at; }
  // What is reckoned of the fights of the game reckoned now, to be kept with it; and given back to it, in whatever
  // process it is taken up: the same fights by the same rules, which number them for themselves (the caller answers
  // for the rules being the same: StartSnapshots, by the content its key carries).
  // Every answer, whatever was asked (OR-13480): a page asks for a verdict by as few fights as settle it, seldom for
  // the whole forecast, and with the forecasts alone kept the first page of every world made ahead fought its fights
  // again, 84 of them, between Play and the first press answered.
  written(): WrittenForecast[] {
    return Object.entries(this.now).flatMap(([of, kept]) => ForecastScopes.answers(of, kept)
      ? kept.all().map(k => ({ of, ...k })) : []);
  }
  given(kept: readonly WrittenForecast[], rules: number): void {
    const now: Record<string, unknown> = { ...this.now };
    for (const { of, canon, value } of kept) {
      const key = ForecastKeys.read(canon, rules), at = now[of];
      if (ForecastScopes.answers(of, at)) { at.set(ForecastKeys.id(key), ForecastKeys.canonical(key), value); }
    }
  }
  // What is kept for the reckoning's own use, and is no answer: each fight as it was played, and who stood in it.
  private static readonly working: ReadonlySet<string> = new Set(['tried', 'braced']);
  private static answers(of: string, kept: unknown): kept is ForecastKept<unknown> {
    return kept instanceof ForecastKept && !this.working.has(of);
  }
  forget(): void { this.games.clear(); this.said.clear(); this.now = ForecastScopes.fresh(); }
  private static fresh(owner?: string): Scope {
    return { ...owner ? { owner } : {}, reckoned: new ForecastKept(200),
      beyond: new ForecastKept(200), asks: new ForecastKept(200), doubted: new ForecastKept(200),
      outclassed: new ForecastKept(200),
      fells: new ForecastKept(200), tried: new ForecastKept(10000), foreseen: new Map(),
      braced: new ForecastKept(200), causes: new Map(),
      weighed: new Weighed() };
  }
}
