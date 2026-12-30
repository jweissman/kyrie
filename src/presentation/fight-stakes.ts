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
  // Of one who fights by figures, what it would do to the figure stands first (Figures).
  static row(a: Move): { stake?: string; stakeBrief?: string } {
    const stake = this.of(a), best = this.likeliest(a), { step } = a;
    // How likely it breaks the heavy blow is then for the line under the row: "breaks the figure, 1 in 3 breaks it" had
    // said two things in one word, on four of a phone's lines.
    const brief = !stake ? '' : a.turns ? 'turns it aside' : step ? '' : `${Odds.said(best!.breaks!.odds)} breaks it`;
    return !stake && !step ? {} : { stake: [step?.said, stake].filter(Boolean).join(' · '),
      stakeBrief: [a.turns && step ? this.beside[step.does] ?? step.brief : step?.brief, brief].filter(Boolean).join(', ') };
  }
  // A step's fewest words, for the row of a guard that turns a blow too, which says both on one of a phone's lines.
  private static readonly beside: Partial<Record<string, string>> = { begins: 'begins', goes: 'goes on' };
  // The same for a step aimed at one alone, whose odds and harm its row would say but for the figure.
  static aimed(a: Move, ahead: { odds?: string; harm?: string; stake?: string }): { stake?: string } {
    const { stake } = this.row(a);
    return a.step && stake ? { stake: [stake, ...this.noted(ahead)].filter(Boolean).join(', ') } : {};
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
  // it. Never the plain blow, which stands first already. Beside it, or where nothing is gathered, the steps that would
  // do most for the figure of one who fights by them, one of each kind, the two in all: what finishes it, then what
  // goes on with it, then what begins one.
  static risen(moves: readonly Move[]): string[] {
    const own = moves.filter(a => !['melee', 'ranged'].includes(a.id));
    const answer = own.filter(a => this.of(a))
      .sort((a, b) => Number(!!b.turns) - Number(!!a.turns) || this.most(a, b))[0];
    const steps = own.filter(a => a !== answer && a.step && this.worth.includes(a.step.does)).sort((a, b) =>
      this.worth.indexOf(a.step!.does) - this.worth.indexOf(b.step!.does) || this.most(a, b));
    const kinds = steps.filter((a, i) => a.step!.kind !== answer?.step?.kind
      && steps.findIndex(b => b.step!.kind === a.step!.kind) === i);
    return [...answer ? [answer] : [], ...kinds].slice(0, steps.length ? 2 : 1).map(a => a.id);
  }
  private static readonly worth = ['finishes', 'goes', 'begins'];
  private static most(a: Move, b: Move): number { return (b.rank ?? 0) - (a.rank ?? 0); }
}
