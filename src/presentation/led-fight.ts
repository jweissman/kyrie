import type { Reckoning } from './danger-sense';
import type { Mark, Why } from './glance-types';
import { ReckonSample } from './reckon-sample';

// How far the page keeps from leading into a fight. never: something else is led, or the page says what keeps the aim.
// last: only where nothing else worth doing first is known of, plain, at a risk.
export type KeptFrom = 'never' | 'last';
// Which fights the page leads into, the one rule (OR-13047), read of the same reckoning as its words:
// - never into one a company "may well lose", or that "could go against" it: lost one time in four or more
//   (ReckonSample.likely); nor, one alone, into one they could fall in at all, for no one then stands over them
//   (DR-397, OR-11133);
// - into one a company would likely win, and that whoever plays "may well fall" in (one time in four or more:
//   ReckonSample.apt), last: a hand to hire first, a level to sleep for, a room not yet seen, other work (AimRefused).
//   Never led into at all, it kept a mage and her friend from a single goblin, at every door of a first level;
// - into any other like any way, its row saying what it is.
// None of the first two is gold. Each stands on the page still, asked before it is begun.
export class LedFight {
  // Of a company's, by the few of its fights the lead reads it by (never), so that no row is kept from while the lead
  // goes to it: the spiders of a strongroom, beaten in the first twelve fights of twelve and in 148 of all 192, had
  // held its door from a warrior led to that door six times, and out and in again (OR-13144). One those few say she
  // should win, and its words doubt, is led to last.
  static kept(r: Pick<Reckoning, 'danger' | 'mortal' | 'odds' | 'apt' | 'never'>, alone: boolean): KeptFrom | undefined {
    const doubted = r.danger === 'grave' || r.danger === 'deadly'
      || (r.danger === 'hard' && (r.odds?.[0] ?? 1) < ReckonSample.likely);
    if (alone ? doubted || r.mortal : r.never ?? doubted) { return 'never'; }
    return r.apt || doubted ? 'last' : undefined;
  }
  // Of the fights a company's reckoning has played so far, whether it is never led into, once they settle it; at the
  // most, by the worse side of the doubt whether it is likely won, as its words are (ReckonSample.doubt).
  static never(played: readonly { won: boolean; lead: boolean }[]): boolean | undefined {
    return ReckonSample.side(played, ReckonSample.likely) ?? (played.length < ReckonSample.most ? undefined : true);
  }
  // The same of a whole reckoning, by the first of its fights that settle it, so many of them played at a time (by).
  static settled(played: readonly { won: boolean; lead: boolean }[], by: number): boolean | undefined {
    for (let n = by; n <= played.length; n += by) {
      const never = this.never(played.slice(0, n));
      if (never !== undefined) { return never; }
    }
    return undefined;
  }
  // A way into one never led into, with no reason to be led by but that what lies there is not yet seen: passed over,
  // and the aim's still where it is (AimLed.inward answers for it).
  static ventured(marks: readonly Mark[], whys: readonly Why[]): boolean {
    return this.of({ marks }) === 'never' && whys.length > 0 && whys.every(w => this.unseen.has(w));
  }
  private static readonly unseen = new Set<Why>(['opened', 'unvisited', 'unlooked', 'leads', 'deeper', 'onward']);
  // The same of a row, by its marks (Marks.fight).
  static of({ marks }: { marks: readonly Mark[] }): KeptFrom | undefined {
    return marks.some(m => m.kept === 'never') ? 'never' : marks.find(m => m.kept)?.kept;
  }
}
