import type { Call, Predicate } from 'kyr-lang';

// What of a schema's precondition is left to ask of a candidate binding once its joins have proved some of its parts
// (Operators.bindings): every part but those, in the precondition's own shape. A part proved is a fact of the top
// conjunction the join found, or one tested of the candidate whole, each asking of nothing unbound (no ?variable): it
// holds of every candidate the join gives, so asking it again of each, as the whole precondition had been, asked the
// same question twice (OR-9102: the legal actions' every candidate tested against every fact its join had found).
// Kept by its asker (Operators, by schema), by the parts proved.
export class PreconditionRest {
  private static readonly holds: Predicate = { kind: 'boolean', value: true };
  // Whether a part, once found or tested of a candidate, holds of it for good: it asks of nothing left unbound.
  static proves(atom: Call): boolean { return atom.args.every(a => !a.startsWith('?')); }
  static of(requires: Predicate, proved: ReadonlySet<Call>, byKey: Map<string, Predicate>): Predicate {
    if (!proved.size) { return requires; }
    const key = this.conjuncts(requires).map(p => proved.has(p as Call) ? 1 : 0).join('');
    let rest = byKey.get(key);
    if (!rest) { rest = this.without(requires, proved) ?? this.holds; byKey.set(key, rest); }
    return rest;
  }
  // The precondition without the parts proved, each conjunction of it kept as it was where both its sides are left.
  private static without(p: Predicate, proved: ReadonlySet<Call>): Predicate | undefined {
    if (p.kind === 'call' && proved.has(p)) { return undefined; }
    if (p.kind !== 'and') { return p; }
    const left = this.without(p.left, proved), right = this.without(p.right, proved);
    return left && right ? (left === p.left && right === p.right ? p : { ...p, left, right }) : left ?? right;
  }
  private static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
}
