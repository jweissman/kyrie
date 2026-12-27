import { Processes } from '../process';
import { Anew } from './anew';
import type { PlayerFrame } from './player-frame';

// Whoever here has an undertaking to give (OR-11795): a question open to them now, whose answer would have the company
// hold an aim it does not. It shows in how they are, and the page says so before they are spoken to (GlanceLines), and
// leads to them before those with only something to tell (Adrift).
export class Givers {
  // Each such question, by its row, with whom it is put to.
  static of(frame: PlayerFrame): ReadonlyMap<string, string> {
    return frame.reading('givers', () => new Map(frame.spoken.filter(r => !r.action.addressee && !r.action.recalls
      && Processes.opened(frame.campaign, frame.knowing.taught(r.action)).length > 0)
      .map(r => [r.choice.id, r.action.speaker!])));
  }
  // Who has something to be asked now, of the revision's one offer (OR-7964), never the campaign asked again; who an
  // undertaking to give; and who, met before, words of their own for what has changed since (Anew, OR-12411). A word of
  // the rules said to them (OR-9500: asking them to join) is nothing to ask them.
  static marks(frame: PlayerFrame): Record<'asked' | 'gives' | 'anew', Set<string>> {
    const words = [...Anew.of(frame)].flatMap(([who, news]) => news.words ? [who] : []);
    return { asked: new Set(frame.offered.flatMap(a => a.speaker && !a.addressee ? [a.speaker] : [])),
      gives: new Set(this.of(frame).values()), anew: new Set(words) };
  }
}
