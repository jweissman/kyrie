import type { Change, Operator, Predicate } from './module';

// An act's price, said once (OR-8483): `Action buy_crate "Buy the crate" at works with merrow for 12 gold { … }`. The
// parser lowers it to what 323 acts of the corpus had written by hand: the company can pay it (quantity(actor, gold)
// >= 12, after the act's own Requires), and on success pays it, first of all it does: the gold taken from the company,
// and handed to the one the act is with, where it is with someone, or else spent. So the gold's way to its
// destination is the form's, as it is in the scene dialect (payTo).
export class ActPrice {
  static lower(action: Operator, gold: number, payee: string | undefined, required: boolean): void {
    const guard: Predicate = { kind: 'compare', left: this.gold('actor'), right: { kind: 'number', value: gold },
      operator: '>=' } as Predicate;
    action.requires = required ? this.after(action.requires, guard) : guard;
    const paid: Change[] = [{ kind: 'decrease', call: this.gold('actor'), value: { kind: 'number', value: gold } },
      ...payee ? [{ kind: 'increase' as const, call: this.gold(payee), value: { kind: 'number' as const, value: gold } }]
        : []];
    action.success = [...paid, ...action.success];
  }
  // A condition with another after its last part, nested as a written conjunction is (`and` binds to the right).
  private static after(p: Predicate, last: Predicate): Predicate {
    return p.kind === 'and' ? { ...p, right: this.after(p.right, last) } : { kind: 'and', left: p, right: last };
  }
  private static gold(who: string): Extract<Change, { kind: 'decrease' }>['call'] {
    return { kind: 'call', name: 'quantity', args: [who, 'gold'] };
  }
}
