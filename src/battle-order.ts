import { Expressions } from './rules/expressions';
import { Effects } from './effects';
import { Fighting } from './rules/fighting';
import type { BattleDraws } from './battle-draws';
import type { Fighter } from './model';

// A fight's order: each creature's initiative, rolled once, as it first stands in the fight (SRD 5.1: everyone acts in
// the same order every round; the design of 8 December, doc/design/proposal-2026-12-08-combat.md, its Decided §1).
// Rolled again each round (src/battle.ts had), the order the page drew changed under the player, and a foe last in one
// round and first in the next struck twice before they could answer (the combat study, 29 November). Each creature's
// roll is from its own stream, by its place in the fight (BattleDraws), so that no other draw moves it.
export class BattleOrder {
  private readonly rolled = new Map<string, number>(); private dice?: Expressions;
  constructor(private readonly base: string, private readonly draws: BattleDraws) {}
  // Initiative for each standing that has none yet: those the fight began with as it begins, one that joins it (a
  // summoning, one come late) as it joins, its place in the order its roll's from the next round on.
  place(fighters: readonly Fighter[]) {
    for (const f of fighters.filter(x => x.hp > 0 && !this.rolled.has(x.id))) {
      const dice = (this.dice ??= new Expressions(this.base)).keyed(`i:${this.draws.of(f.id)}`);
      this.rolled.set(f.id, Fighting.initiative(Effects.modifiers(f), Effects.scores(f).dexterity,
        () => dice.number('1d20')));
    }
  }
  // The round's order: the living, highest roll first, ties as they stand in the fight.
  round(living: readonly Fighter[]): { id: string; roll: number }[] {
    return living.map(f => ({ id: f.id, roll: this.rolled.get(f.id)! })).sort((a, b) => b.roll - a.roll);
  }
  // Who acts next, each standing once, in turn: those still to act this round (pending, the one acting first), then
  // the rest as the next round has them.
  next(pending: readonly string[], fighters: readonly Fighter[]): string[] {
    const standing = new Set(fighters.filter(f => f.hp > 0).map(f => f.id));
    const now = pending.filter((id, i) => !i || standing.has(id)), owed = new Set(now);
    return [...now, ...this.round(fighters.filter(f => standing.has(f.id) && !owed.has(f.id) && this.rolled.has(f.id)))
      .map(r => r.id)];
  }
}
