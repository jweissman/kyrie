import { Effects } from './effects';
import type { Fighter, Moment } from './model';
import type { Expressions } from './rules/expressions';
import { Fighting } from './rules/fighting';

// Who draws a fight's dice, by a stable identity: each creature by its place among those the fight began with, and one
// that joins it (a summoning) by the order it first draws in, never by its id, which an installation's name prefixes
// (test/random-streams: a renamed installation's fight rolls as it did). With the round, the key of its stream
// (Expressions.keyed; OR-6302).
export class BattleDraws {
  private readonly at = new Map<string, number>();
  constructor(ids: readonly string[]) { ids.forEach(id => this.of(id)); }
  of(id: string): number {
    let n = this.at.get(id);
    if (n === undefined) { n = this.at.size; this.at.set(id, n); }
    return n;
  }
  initiative(fighters: Fighter[], expressions: Expressions, round: number, opening?: Moment) {
    const rolls = fighters.map(f => {
      const m = Effects.modifiers(f), dice = expressions.keyed(`${round}:${this.of(f.id)}:i`);
      return { id: f.id, roll: Fighting.d20(() => dice.number('1d20'), m)
        + Fighting.statMod(Effects.scores(f).dexterity) + (m.initiative ?? 0) };
    }).sort((a, b) => b.roll - a.roll);
    if (opening) {
      // The side that saw the other first keeps the order it rolled, and goes before the other side.
      const first = new Set(fighters.filter(f => (f.team === 'fighters') === (opening === 'seen')).map(f => f.id));
      rolls.sort((a, b) => Number(first.has(b.id)) - Number(first.has(a.id)));
    }
    return rolls;
  }
}
