import type { CombatEvent, Fighter, Outcome } from './model';
import { Counted } from './counted';

// A fight won told in its own words, by how it went (the lead's ruling on OR-8133, 21 December: "The fight is won."
// told nine times over one walk where it had been six, the repetition census's told-again over its ratchet): over
// whom (the other side, as the fight's end records it: "over the rats", "over the barrow-thane", a band of several
// kinds by the strongest of it), and whether the company came out of it unhurt. Never a reroll: the same fight is told
// the same way every time, and two fights differ as they went. "The fight is won" begins it still, the end every client
// and spec knows it by.
type Ended = Extract<CombatEvent, { type: 'end' }>;
export class FightEnd {
  // What a fight's end records of itself, won by the company: the other side, strongest first, and whether every one
  // of the company is whole (Battle.finish).
  static ended(fighters: readonly Fighter[], end: Omit<Ended, 'type' | 'beaten' | 'unhurt'>): Ended {
    return { type: 'end', ...end, ...this.of(fighters, end.outcome) };
  }
  private static of(fighters: readonly Fighter[], outcome: Outcome): Pick<Ended, 'beaten' | 'unhurt'> {
    if (outcome !== 'fighters') { return {}; }
    const beaten = fighters.filter(f => f.team !== outcome).sort((a, b) => b.maxHp - a.maxHp).map(f => f.name);
    const ours = fighters.filter(f => f.team === outcome);
    const whole = ours.length > 0 && ours.every(f => f.hp >= f.maxHp);
    return { ...beaten.length ? { beaten } : {}, ...whole ? { unhurt: true } : {} };
  }
  static won(end: Pick<Ended, 'beaten' | 'unhurt'>): string {
    const over = this.over(end.beaten ?? []);
    return `The fight is won${over ? ` over ${over}` : ''}${end.unhurt ? ' without a wound' : ''}.`;
  }
  // The other side by its one kind ("Rat 1", "Rat 2": the rats), or the strongest named first of several kinds (the
  // fight's end lists them strongest first) and the rest.
  private static over(names: readonly string[]): string | undefined {
    const kinds = [...new Set(names.map(n => n.replace(/\s+\d+$/, '')))];
    if (!kinds[0]) { return undefined; }
    const kind = kinds[0], bare = kind.replace(/^(the|a|an) /i, ''), several = names.length > 1;
    if (kinds.length > 1) { return `${bare !== kind ? `the ${bare}` : kind} and the rest`; }
    if (several || /\s\d+$/.test(names[0]!)) { return `the ${Counted.plural(bare.toLowerCase())}`; }
    return bare !== kind ? `the ${bare}` : kind;
  }
}
