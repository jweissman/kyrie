import { Counted } from '../counted';

// A fight's exchanges as every client tells them, in one grammar (the combat study, 29 November: a log that ran the
// rounds together, so that whose blow fell when, and what was new since the player last chose, had to be worked out):
// in order, a round said where it begins, and what has happened since the company last acted told as new. The
// engine's telling of each exchange is CombatTelling's; this is only its order and its marks, light enough for any
// client's page.
export interface RoundLine { text: string; kind: 'round' | 'blow' | 'latest'; round: number }
export interface Exchanged { text: string; round: number; actor?: string }
export class RoundsTold {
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
  // Where what is new begins: the company's last act, else the start.
  static since(exchanges: readonly Exchanged[], ours: ReadonlySet<string>): number {
    for (let i = exchanges.length - 1; i >= 0; i--) {
      if (exchanges[i]!.actor && ours.has(exchanges[i]!.actor!)) { return i; }
    }
    return 0;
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
