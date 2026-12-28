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
  static kept(r: Pick<Reckoning, 'danger' | 'mortal' | 'odds' | 'apt'>, alone: boolean): KeptFrom | undefined {
    if (r.danger === 'grave' || r.danger === 'deadly' || (alone && r.mortal)
      || (r.danger === 'hard' && (r.odds?.[0] ?? 1) < ReckonSample.likely)) { return 'never'; }
    return r.apt ? 'last' : undefined;
  }
  // Of the fights a company's reckoning has played so far, whether it is never led into, once they settle it; at the
  // most, by the worse side of the doubt whether it is likely won, as its words are (ReckonSample.doubt).
  static never(played: readonly { won: boolean; lead: boolean }[]): boolean | undefined {
    return ReckonSample.side(played, ReckonSample.likely) ?? (played.length < ReckonSample.most ? undefined : true);
  }
  // A way into one never led into, with no reason to be led by but that what lies there is not yet seen: the aim's own
  // way further into the site it is in is one (deeper), which it answers for (AimLed.inward).
  static ventured(marks: readonly Mark[], whys: readonly Why[], aimed: boolean): boolean {
    return this.of({ marks }) === 'never' && whys.length > 0 && whys.every(w => this.unseen.has(w))
      && !(aimed && whys.includes('deeper'));
  }
  private static readonly unseen = new Set<Why>(['opened', 'unvisited', 'unlooked', 'leads', 'deeper', 'onward']);
  // The same of a row, by its marks (Marks.fight).
  static of({ marks }: { marks: readonly Mark[] }): KeptFrom | undefined {
    return marks.some(m => m.kept === 'never') ? 'never' : marks.find(m => m.kept)?.kept;
  }
}
