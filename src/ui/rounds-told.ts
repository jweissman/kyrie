import { Counted } from '../counted';

// A fight's exchanges as every client tells them, in one grammar (the combat study, 29 November: a log that ran the
// rounds together, so that whose blow fell when, and what was new since the player last chose, had to be worked out):
// in order, a round said where it begins, and what has happened since the company last acted told as new. The
// engine's telling of each exchange is CombatTelling's; this is only its order and its marks, light enough for any
// client's page.
export interface RoundLine { text: string; kind: 'round' | 'blow' | 'latest'; round: number }
export interface Exchanged { text: string; round: number; actor?: string }
// A fight as its rounds are counted: its record's rounds begun, and the fight met before it in its command.
interface Fought { record: readonly { type: string }[]; previous?: { battle: Fought; onset: readonly string[] } }
export class RoundsTold {
  static onset(fight: Fought) {
    return (fight.previous?.onset ?? []).map(text => ({ text, detail: '', round: this.before(fight) + 1 }));
  }
  // ours: the company's own (by id); what came of the company's last act and everything after it is new.
  static lines(exchanges: readonly Exchanged[], ours: ReadonlySet<string>): RoundLine[] {
    const fresh = RoundsTold.since(exchanges, ours), out: RoundLine[] = [];
    let round = 0;
    exchanges.forEach((e, i) => {
      if (e.round !== round) { round = e.round; out.push({ text: RoundsTold.heading(round), kind: 'round', round }); }
      out.push({ text: e.text, kind: i >= fresh ? 'latest' : 'blow', round });
    });
    return out;
  }
  // What a phone says again where its eye is (FightStage.Fresh): all that is new, the company's own act first and then
  // each answer to it, and where a round begins between them, its head, so that two blows of two rounds are never read
  // as one round's (impatient-presser-v3-2, P30-P31: "the rat's bite catches Aled, for 3." and "the rat's bite misses
  // Aled." under Round two, a round apart, read as two bites at once). It had been the newest two lines, and an act
  // that two foes answered was never told (OR-10872; impatient-presser-v3-4, P15 and P130: Aled's turn, and Wenna's,
  // spent, and only the rat's two bites, and the bear's, said of them). By place in lines.
  static fresh(lines: readonly RoundLine[]): Set<number> {
    const from = lines.findIndex(l => l.kind === 'latest');
    return new Set(from < 0 ? [] : lines.flatMap((l, i) =>
      l.kind === 'latest' || (l.kind === 'round' && i > from) ? [i] : []));
  }
  // Where what is new begins: the company's last act, else the start.
  static since(exchanges: readonly Exchanged[], ours: ReadonlySet<string>): number {
    for (let i = exchanges.length - 1; i >= 0; i--) {
      if (exchanges[i]!.actor && ours.has(exchanges[i]!.actor!)) { return i; }
    }
    return 0;
  }
  // The rounds of the fights met before this one in the same command (its previous battle), which its own are
  // counted on from: a fight that fell on the company as another ended had said "Round one" again (OR-10210).
  static before(fight: Fought): number { return fight.previous ? RoundsTold.reached(fight.previous.battle) : 0; }
  // The round a fight has reached, counted on from the fights before it in its command.
  static reached(fight: Fought): number {
    return RoundsTold.before(fight) + fight.record.filter(e => e.type === 'initiative').length;
  }
  // Where a round begins in the telling, in the head's own words ("Round two": OR-8024, the head had said "Round two"
  // over a telling that said "Round 2").
  static heading(round: number): string { return RoundsTold.head(round).title; }
  // The fight's head, as every client names it (the owner's play, 4 December: "A Fight" and a red square had said
  // nothing): a sword, and the round it is in, its number in words ("Round one").
  static head(round: number): { emblem: string; title: string } {
    const n = Math.max(1, round);
    return { emblem: 'fight', title: `Round ${Counted.words[n] ?? n}` };
  }
}
