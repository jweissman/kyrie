import type { Call, Predicate, Value } from './world-definition';

// What a condition asks of one fact or measure, and where: as a fact that holds, or as a number compared (as); and
// inside which nots and counts, the outermost first (within). An unknown first named in one of those is found there,
// and is its own.
export interface Asked { call: Call; as: 'fact' | 'number'; within: readonly Predicate[] }

// Every fact and measure a condition reads, through every kind of expression there is (OR-13927). A reader that names
// for itself the kinds it goes into stops at one it does not name, and says nothing of it: a Query that asked itself
// in a count compiled, and overflowed the stack when it was asked (OR-11553). Here a kind not known is an error.
export class ExpressionWalk {
  static asks(p: Predicate | Value): Asked[] {
    const out: Asked[] = [];
    this.part(p, 'fact', [], out);
    return out;
  }
  private static part(p: Predicate | Value, as: Asked['as'], within: readonly Predicate[], out: Asked[]): void {
    switch (p.kind) {
      case 'call': out.push({ call: p, as, within }); return;
      case 'not': this.part(p.value, 'fact', [...within, p.value], out); return;
      case 'count': this.part(p.of, 'fact', [...within, p.of], out); return;
      case 'and': case 'or': this.part(p.left, 'fact', within, out); this.part(p.right, 'fact', within, out); return;
      case 'compare': case 'arith':
        this.part(p.left, 'number', within, out); this.part(p.right, 'number', within, out); return;
      case 'boolean': case 'number': case 'deem': return;
      default: throw new Error(`ExpressionWalk does not know the kind ${JSON.stringify((p as { kind?: unknown }).kind)}`);
    }
  }
}
