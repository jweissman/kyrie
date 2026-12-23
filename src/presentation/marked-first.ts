import { Aspects } from './aspects';
import { Emphasis } from './emphasis';
import type { Candidate, Situation } from './promotion';
import type { Aspect, Why } from './glance-types';

// What the Atlas marks outweighs what it does not (the owner, 19 November, AT-11: "a matching opportunity beneath a
// lens … should outweigh at least non-atlas-indicated items"; 1 December, DR-054: marked acts preferred for the four as
// a general matter), as the page is seen: an act led for what it is had counted as marked by an exploration that
// nothing draws, and the taproom's fiddle had stood plain for sixteen turns over the notice beside it (OR-10746).
interface Stood { c: Candidate; all: Why[] }
// along: the ways someone who might join is perceived along, led with for nothing else (Promotion.along); fill: the
// four of a pool, as Promotion fills them; here: whether a row is of what is here to be done.
export interface FirstAt<T> { along: readonly T[]; s: Situation; lone: boolean;
  fill(pool: T[], s: Situation, lone: boolean): T[]; here(x: T): boolean }

export class MarkedFirst {
  // Three standings, by every reason a row is drawn by (all), so that a way to a bed bearing who is perceived along it
  // (kite's taproom at nightfall) is not weighed bare: a mark drawn on it, which outweighs any number of the four's
  // others; led for what it is, or for somewhere not yet been, and drawn plain; and bare, for a need or the life of
  // the place.
  static readonly outweighs = 5;
  static standing(x: Stood): number {
    const aspects = this.aspects(x);
    return aspects.some(a => Emphasis.lights.includes(a)) ? this.outweighs
      : Number(aspects.length > 0 || Aspects.weighs({ ...x.c, whys: x.all }));
  }
  private static aspects({ c, all }: Stood): readonly Aspect[] { return Aspects.of({ ...c, whys: all }); }
  private static borne(xs: readonly Stood[]): number { return xs.reduce((n, x) => n + this.standing(x), 0); }
  // Of what is here to be done, one left out takes the place of one that stands lower, where the four lose nothing for
  // it, never fewer rows nor fewer marked (a first try ranked marked first, and at kite's road "Help him" shut out both
  // the wagoner's talk and his cart by the one-a-person and one-own rules). Tried with what stands lower and is not led
  // withdrawn: the cards had come in for the fiddle, plain for plain, and the notice stayed out.
  // Nor does someone's talk put out their own deed (a shoulder to the wagoner's wheel), one of the two being led.
  // Last, a way someone is perceived along, no reason to lead a place with going to look (the scene's four keep what is
  // here), but marked, and a plain act's place is a marked one's; never that of somewhere not yet been, as good a
  // reason to go (the store's churchyard had given place to a yard walked through already).
  static of<T extends Stood>(fit: readonly T[], at: FirstAt<T>): T[] {
    let out = at.fill([...fit], at.s, at.lone);
    const ranked = fit.filter(x => at.here(x)).sort((a, b) => this.standing(b) - this.standing(a));
    for (const m of [...ranked, ...at.along]) {
      if (out.some(x => x.c.choice === m.c.choice)) { continue; }
      const least = this.standing(m), pool = fit.filter(x => x.c.choice !== m.c.choice && (out.includes(x)
        || !at.here(x) || this.standing(x) >= least));
      const plain = out.filter(x => at.here(x) && this.standing(x) < least
        && !(at.along.includes(m) ? this.aspects(x).length : m.c.kind === 'talk' && x.c.subject === m.c.subject));
      for (const u of plain.reverse()) {
        const tried = at.fill(this.placed(fit, m, pool.filter(x => x !== u)), at.s, at.lone);
        if (tried.includes(m) && tried.length >= out.length && this.borne(tried) > this.borne(out)) {
          out = tried; break;
        }
      }
    }
    return out;
  }
  // A pool with a row in it where it ranks, or last where it is not ranked (perceived along a way).
  private static placed<T extends Stood>(fit: readonly T[], m: T, pool: T[]): T[] {
    return fit.includes(m) ? fit.filter(x => x === m || pool.includes(x)) : [...pool, m];
  }
}
