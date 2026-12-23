import { ModuleWriter, ObservationText, type World, type WorldDelta } from 'kyr-lang';
import type { ActConsequence, Regard } from '../record/act-consequence';

// How someone thinks of the company, moved by a command, typed from the world's own change (its delta) as experience is
// (BodyConsequences), never declared by an author nor read from what was said (OR-9681): one consequence for each
// person, how far their standing with it rose or fell (standingWith, data/rules/bonds.kyr) and whether they are
// grateful to it now, or no longer (grateful, people.kyr).
// These two are the world's words for regard, the ones that bear on play: a price, a greeting, who would come along.
// Others that touch on it are not regard and are told already: willing is a readiness, told by the row that asks them
// along; tolerates, peaceable and hostile a disposition, told by who bars the way and by the fight; rankIn and deedsFor
// an institution's record, chalked in its own words; owes and inDebtTo a debt, kept in an aim. An adventure's own
// measure (Quittance's regard) is its bookkeeping, which nothing here can tell from any other (OR-10580).
// Only what the company has grounds for is a consequence to it: the regard of someone it could see think it. That is
// whoever is with it as the command ends, awake, not hidden from it nor it in the dark; or whoever the act itself was
// done for, with it as it was done (one let out of the lock-up, who goes). Of anyone else it is the world elsewhere:
// the shrine-keeper whose bell was sold across the green thinks less of the company, and says so when next it comes.
export class RegardConsequences {
  static readonly relations: ReadonlySet<string> = new Set(['standingWith', 'grateful']);
  // done: whose regard the act's own changes wrote.
  static of(delta: WorldDelta, company: string, { before, after, done = [] }: { before: World; after: World;
    done?: readonly string[] }): ActConsequence[] {
    const by = new Map<string, Pick<Regard, 'amount' | 'grateful'>>();
    for (const c of delta.changes) {
      const [who, of] = c.args;
      if (!this.relations.has(c.name) || !who || of !== company) { continue; }
      const was = by.get(who) ?? { amount: 0 };
      by.set(who, c.name === 'grateful' ? { ...was, grateful: c.sign === '+' }
        : { ...was, amount: was.amount + (c.sign === '+' ? 1 : -1) * (c.value ?? 0) });
    }
    if (!by.size) { return []; }
    const lit = !this.holds(after, 'benighted', company);
    return [...by].filter(([who, r]) => (r.amount || r.grateful !== undefined) && this.awake(after, who)
      && ((lit && this.beside(after, who, company)) || (done.includes(who) && this.beside(before, who, company))))
      .map(([who, r]) => ({ kind: 'regard' as const, who, name: ObservationText.label(after, who), ...r,
        handled: 'told' as const }));
  }
  private static awake(w: World, who: string): boolean {
    return !w.module.queries.some(q => q.name === 'alert') || w.test(ModuleWriter.call('alert', who));
  }
  private static beside(w: World, who: string, company: string): boolean {
    const here = w.relates('at') ? w.one('at', company) : undefined;
    return ((!!here && w.one('at', who) === here) || this.holds(w, 'travelsWith', who, company))
      && !this.holds(w, 'unseen', who, company);
  }
  private static holds(w: World, relation: string, ...args: string[]): boolean {
    return w.declares(relation) && w.test(ModuleWriter.call(relation, ...args));
  }
}
