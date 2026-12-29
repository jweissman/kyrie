import type { BattleState, CombatEvent, Fighter, Outcome } from './model';
import { Counted } from './counted';
import { FightChange } from './fight-change';

// A fight won told in its own words, by how it went (the lead's ruling on OR-8133, 21 December: "The fight is won."
// told nine times over one walk where it had been six, the repetition census's told-again over its ratchet): over
// whom (the other side, as the fight's end records it: "over the rats", "over the barrow-thane", a band of several
// kinds by the strongest of it), and whether the company came out of it unhurt. Never a reroll: the same fight is told
// the same way every time, and two fights differ as they went. "The fight is won" begins it still, the end every client
// and spec knows it by.
type Ended = Extract<CombatEvent, { type: 'end' }>;
export class FightEnd {
  // What a fight's end records of itself, won by the company: the other side, strongest first, and whether every one
  // of the company is whole (Battle.finish) and was never wounded in it: a wound healed before the end is a wound still
  // (Tam bitten for 5 by the wolves and healed by his second wind had been told "won … without a wound":
  // impatient-presser-v3-1, P42, OR-10181).
  static ended(fighters: readonly Fighter[], end: Omit<Ended, 'type' | 'beaten' | 'unhurt'>,
    history: readonly CombatEvent[] = []): Ended {
    return { type: 'end', ...end, ...this.of(fighters, end.outcome, history) };
  }
  private static of(fighters: readonly Fighter[], outcome: Outcome, history: readonly CombatEvent[]):
    Pick<Ended, 'beaten' | 'unhurt'> {
    if (outcome !== 'fighters') { return {}; }
    const beaten = fighters.filter(f => f.team !== outcome).sort((a, b) => b.maxHp - a.maxHp).map(f => f.name);
    const ours = fighters.filter(f => f.team === outcome);
    const wounded = FightChange.wounded(history, ours.map(f => f.id));
    const whole = ours.length > 0 && !wounded && ours.every(f => f.hp >= f.maxHp);
    return { ...beaten.length ? { beaten } : {}, ...whole ? { unhurt: true } : {} };
  }
  // An end naming whom it was won over as the fight had them (its own record is by each creature's name): of one alone,
  // as it is called there ("the dead cat", in the bone-house it is named by).
  static over(end: Ended, { combatants }: Pick<BattleState, 'combatants'>): Ended {
    const foes = combatants.filter(f => f.team !== 'fighters');
    return end.beaten?.length === 1 && foes.length === 1 ? { ...end, beaten: [foes[0]!.name] } : end;
  }
  static won(end: Pick<Ended, 'beaten' | 'unhurt'>): string {
    const over = this.beaten(end.beaten ?? []);
    return `The fight is won${over ? ` over ${over}` : ''}${end.unhurt ? ' without a wound' : ''}.`;
  }
  // Won with every one of the other side fallen: their fall and the end said once (who: as their fall names
  // them).
  static felled(who: string, several: boolean, end: Pick<Ended, 'unhurt'>): string {
    return `The fight is won${end.unhurt ? ' without a wound' : ''}: ${who.replace(/^an? /i, 'the ')} ${several ? 'have' : 'has'} fallen.`;
  }
  // The other side by its one kind ("Rat 1", "Rat 2": the rats), or the strongest named first of several kinds (the
  // fight's end lists them strongest first) and the rest. A band's members by the band, never by their place in it
  // ("won over the second of the king's men and the rest": OR-11490).
  private static beaten(names: readonly string[]): string | undefined {
    const all = names.map(n => FightEnd.placed.exec(n)?.[1] ?? n.replace(/\s+\d+$/, '')), kind = all[0];
    if (!kind) { return undefined; }
    // One of several alike is told by its kind among others too ("won over Gnoll and the rest", of two and a cur).
    const strongest = this.those(kind, all.filter(k => k === kind).length, /\s\d+$/.test(names[0]!));
    return all.some(k => k !== kind) ? `${strongest} and the rest` : strongest;
  }
  private static those(kind: string, count: number, numbered: boolean): string {
    const bare = kind.replace(/^(the|a|an) /i, ''), said = bare !== kind ? `the ${bare}` : kind;
    if (count > 1 && Counted.several(kind)) { return said; }
    return count > 1 || numbered ? `the ${Counted.plural(bare.toLowerCase())}` : said;
  }
  private static readonly placed = new RegExp(`^the (?:${Counted.ordinals.join('|')}) of (.+)$`, 'i');
}
