import type { DreamOpponent } from '../model';
import type { Choice } from '../presentation/choice-list';
import { RehearsalRows as R } from '../presentation/rehearsal-view';
import { Counted } from '../counted';
import { Books } from '../presentation/books';

// What a trial of the books' says of itself (DR-507): how it opens, the rows it is watched by, what its end counts and
// its ways on. Watched, it is paused, taken a blow at a time, hurried, or shown to its end; at the most four rows
// either way (DR-267), the way back to the book always the last.
export class TrialBook {
  static readonly place = 'A trial';
  // The address of a trial of an entry's from the site's root, watched or fought (own); and the entry's own page, by
  // its anchor, a variant's being its kind's.
  static address(entry: string, level: number, own = false): string {
    return `mono.html?trial=${encodeURIComponent(entry)}&level=${level}${own ? '&fight' : ''}`;
  }
  static entry(entry: string): string {
    return Books.entry(entry.split('/')[0]!.replace(/[^a-zA-Z0-9]+/g, '-'));
  }
  static readonly gathering = 'Gathering the company';
  // How many times faster than a fight's own a trial is shown, each in its turn, and what the row to it says.
  static readonly paces = [1, 2, 4];
  private static readonly faster: Record<number, string> = { 1: 'At its own pace', 2: 'Twice as fast',
    4: 'Four times as fast' };
  static after(pace: number): number { return this.paces[(this.paces.indexOf(pace) + 1) % this.paces.length]!; }
  static opening({ level, alone, said }: DreamOpponent & { level: number; alone?: string }): string {
    return `${alone ? `A ${alone}` : 'Four heroes'} of level ${level} ${alone ? 'faces' : 'face'} ${said}.`;
  }
  static watched(playing: boolean, pace: number): Choice[] {
    return playing ? [R.row('hold', 'Pause'), R.row('pace', this.faster[this.after(pace)]!), R.row('end', 'To the end'),
      this.book]
      : [R.row('go', 'Go on'), R.row('next', 'The next blow'), R.row('again', 'From the start'), this.book];
  }
  // The same dice again, or others; and the same foe with the heroes in the player's own hands. One who fights alone is
  // not offered to be watched: the game's tactics know nothing of what is tried (OR-13704).
  static onward(foe: DreamOpponent & { alone?: string }, fought = false): Choice[] {
    const own = this.fight(foe, fought ? 'Fight it again' : 'Fight it yourself');
    return fought ? [own, ...foe.alone ? [] : [R.row('dice', 'Watch it played')], this.book]
      : [R.row('again', 'Watch it again', 'the same dice'), R.row('dice', 'With new dice'), own, this.book];
  }
  static fight(foe: DreamOpponent, label: string): Choice { return R.row(`foe:${foe.id}`, label); }
  static readonly book = R.row('book', 'Back to the book');
  // How the trials watched so far have gone, once there is more than one to count.
  static tally(outcomes: readonly (string | null)[]): string[] {
    const n = outcomes.length, won = outcomes.filter(o => o === 'fighters').length;
    return n < 2 ? [] : [`Of ${Counted.words[n] ?? n} trials watched, the heroes have won ${won ? Counted.words[won] ?? won : 'none'}.`];
  }
}
