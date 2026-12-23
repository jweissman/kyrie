import { Aspects } from './aspects';
import { Emphasis } from './emphasis';
import type { Candidate, Situation } from './promotion';
import type { Aspect, Why } from './glance-types';

// all: every reason a row is drawn by, so that a way bears who is perceived along it.
interface Stood { c: Candidate; all: Why[] }
// all: how many the four are; fill: the four of a pool, as Promotion fills them; here: whether a row is of what is here
// to be done.
export interface Filled<T> { s: Situation; lone: boolean; all: number; here(x: T): boolean;
  fill(pool: T[], s: Situation, lone: boolean): T[] }

// Marked acts preferred for the four (the owner, 1 December: DR-054), as the page is seen: an act led for what it is
// counts among the marked where the four are ranked and is drawn plain (Aspects.weighs), and the taproom's fiddle had
// stood for sixteen turns over the notice beside it (OR-10746). Where the four are full, each marked act left out takes
// a plain one's place, the last first, and no other row moves: the rest of the four stay, somewhere not yet been
// among them (exploration, drawn by nothing, but a reason to go). With room left no mark is kept out by a plain act: at
// the wanderer's road a first try had put the cart and "Help him, for a share of the load" out for the way on.
export class MarkedFirst {
  private static aspects({ c, all }: Stood): readonly Aspect[] { return Aspects.of({ ...c, whys: all }); }
  // Marked as its row will show it: by every reason it is drawn by (all), as promoted draws its aspects, so that a way
  // to a bed bearing who is perceived along it (kite's taproom at nightfall, companionship on its row) is not weighed
  // bare and given up for a padlock.
  static bears(x: Stood): boolean { return this.aspects(x).length > 0 || Aspects.weighs({ ...x.c, whys: x.all }); }
  static borne(xs: readonly Stood[]): number { return xs.filter(x => this.bears(x)).length; }
  // Whether a mark is drawn on it.
  private static lit(x: Stood): boolean { return this.aspects(x).some(a => Emphasis.lights.includes(a)); }
  static of<T extends Stood>(led: T[], ranked: readonly T[], at: Filled<T>): T[] {
    let out = led;
    if (out.length < at.all) { return out; }
    for (const m of ranked.filter(x => at.here(x) && this.lit(x))) {
      if (out.some(x => x.c.choice === m.c.choice)) { continue; }
      const plain = out.filter(x => at.here(x) && !this.aspects(x).length).reverse();
      const u = plain.find(p => at.fill(out.map(x => x === p ? m : x), at.s, at.lone).length === at.all);
      out = out.map(x => x === u ? m : x);
    }
    return out;
  }
}
