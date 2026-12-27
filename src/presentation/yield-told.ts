import { FightEnd } from '../fight-end';
import type { CombatEvent } from '../model';

// One beaten in a bout is told of once (OR-12601): they fall, get up beaten, and the fight ends of it, three events of
// one blow, and the page had said all three of the man with the adze ("falls", "is beaten, and yields", "They yield").
// Told by the second, which says the others; one who falls for good, and a side that yields to words alone, as before.
export class YieldTold {
  static once(events: readonly CombatEvent[]): CombatEvent[] {
    const beaten = new Set(events.flatMap(e => e.type === 'revive' && e.detail === 'yields' ? [e.target] : []));
    return events.filter(e => !(e.type === 'death' && beaten.has(e.actor))
      && !(beaten.size && e.type === 'end' && e.outcome === 'fighters' && e.reason === 'yielded'));
  }
  // A fight the company has won: a side that yields, by the one of it where it is one; else as FightEnd tells it.
  static won(end: Extract<CombatEvent, { type: 'end' }>): string {
    const beaten = end.beaten ?? [], [one] = beaten;
    if (end.reason !== 'yielded') { return FightEnd.won(end); }
    return one && beaten.length === 1 ? `${one.charAt(0).toUpperCase()}${one.slice(1)} yields.` : 'They yield.';
  }
}
