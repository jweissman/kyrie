import type { Call } from 'kyr-lang';

// The parameters a join binds and the tests it makes possible depend on the schema, not the room
// (OR-10284). Keep the order of those joins, never the rows or their verdicts. A query can propose
// a row with a parameter missing. In that case only, plan the remaining calls with the actual bindings.
export interface JoinStep { atom: Call; tests: Call[]; open: string[]; query: boolean; args: string[] }

export class BindingPlan {
  readonly steps: JoinStep[] = [];
  constructor(readonly names: ReadonlySet<string>, private readonly queries: ReadonlySet<string>,
    private readonly atoms: readonly Call[], bound: Set<string>) {
    let pending = [...atoms];
    while (pending.length) {
      const atom = this.next(pending, bound);
      if (!atom) { break; }
      const open = atom.args.filter(a => names.has(a) && !bound.has(a));
      for (const a of open) { bound.add(a); }
      const tests = pending.filter(a => a !== atom && a.args.every(x => !names.has(x) || bound.has(x)));
      const args = atom.args.map(a => open.includes(a) ? `?$${a}` : a);
      this.steps.push({ atom, tests, open, query: queries.has(atom.name), args });
      pending = pending.filter(a => a !== atom && !tests.includes(a));
    }
  }
  // An incomplete proposal narrows nothing. Drop that query from the joins, leave it to the final
  // precondition, and reconsider even the tests that would have closed had it bound every parameter.
  without(index: number, row: Record<string, string>): BindingPlan {
    const used = new Set(this.steps.slice(0, index).flatMap(s => [s.atom, ...s.tests]));
    used.add(this.steps[index]!.atom);
    return new BindingPlan(this.names, this.queries, this.atoms.filter(a => !used.has(a)), new Set(Object.keys(row)));
  }
  // Prefer a fact joined through a parameter (the local working set) over one known only by a
  // constant. At equal constraint a stored fact precedes a query. Keep declaration order on ties.
  private next(pending: Call[], bound: Set<string>): Call | undefined {
    let best: Call | undefined, score = -Infinity;
    for (const atom of pending) {
      let local = false, known = 0;
      for (const a of atom.args) {
        if (!this.names.has(a)) { known++; }
        else if (bound.has(a)) { known++; local = true; }
      }
      if (known === atom.args.length) { continue; }
      const rank = (local ? 10 : 0) + known - (this.queries.has(atom.name) ? 0.5 : 0);
      if (rank > score) { score = rank; best = atom; }
    }
    return best;
  }
}
