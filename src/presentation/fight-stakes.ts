import { Odds } from './odds';
import type { CombatScreen } from './screen-types';

type Move = CombatScreen['abilities'][number];
// What a move of the hand does about a heavy blow gathered against the company (HeavyBlow, OR-3304), in words on its
// row: a guard turns it; a blow or a hold may break it, and how likely. And which move rises to the hand's
// first rows for that turn, beside the blow.
export class FightStakes {
  static of(a: Move): string | undefined {
    const best = this.likeliest(a);
    return a.turns ?? (best && this.breaks(best));
  }
  private static likeliest(a: Move): Move['targets'][number] | undefined {
    return [...a.targets].filter(t => t.breaks).sort((x, y) => y.breaks!.odds - x.breaks!.odds)[0];
  }
  // As its row carries it: whole, and in few words for a row with no room for the whole ("Fist → the revenant" on a
  // phone, which had said nothing of the blow; its card names it).
  static row(a: Move): { stake?: string; stakeBrief?: string } {
    const stake = this.of(a), best = this.likeliest(a);
    return !stake ? {} : { stake, stakeBrief: a.turns ? 'turns it aside' : `${Odds.said(best!.breaks!.odds)} breaks it` };
  }
  // The odds first: a phone's row cuts its end. And of one put before another there is more to fear from, why
  // (OR-13690).
  static breaks(t: Move['targets'][number]): string {
    return t.breaks ? `${Odds.said(t.breaks.odds)} breaks its ${t.breaks.blow}`
      : t.stops === undefined ? '' : `${Odds.said(t.stops)} stops it before it strikes`;
  }
  // What a blow costs whom it falls on, where it lands (HarmAhead): "2 to 9", which a client says as "for 2 to 9".
  // What stands before their hit points is drawn beside them, and not taken off it.
  static harm([least, most]: readonly [least: number, most: number]): string {
    return most <= 0 ? 'nothing' : least >= most ? String(most) : `${least} to ${most}`;
  }
  // How likely it lands and what it then costs, as a target's row carries them; and as its note says them. Of one with
  // another in front of them, who that is and no more.
  static ahead(t: Move['targets'][number]): { odds?: string; harm?: string; stake?: string } {
    return t.meets ? { stake: `meets ${t.meets}` } : { ...t.odds === undefined ? {} : { odds: Odds.said(t.odds) }, ...t.harm ? { harm: this.harm(t.harm) } : {} };
  }
  static noted({ odds, harm, stake }: { odds?: string; harm?: string; stake?: string }): (string | undefined)[] {
    return [stake, odds, harm && `for ${harm}`];
  }
  // The guard, where it is aimed at the one acting; else the one the tactics would soonest take of those that may break
  // it. Never the plain blow, which stands first already.
  static risen(moves: readonly Move[]): string | undefined {
    return moves.filter(a => !['melee', 'ranged'].includes(a.id) && this.of(a))
      .sort((a, b) => Number(!!b.turns) - Number(!!a.turns) || (b.rank ?? 0) - (a.rank ?? 0))[0]?.id;
  }
}
