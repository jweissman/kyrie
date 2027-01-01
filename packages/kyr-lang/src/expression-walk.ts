import type { Call, Predicate, Value } from './world-definition';

// What a condition asks of one fact or measure, and where: as a fact that holds, or as a number compared (as); and
// inside which nots and counts, the outermost first (within). An unknown first named in one of those is found there,
// and is its own. either: on which side of which alternatives, the outermost first: what is asked on one side of an
// `or` need not hold where the condition does. counted: whether a count is among what it is inside, so that how many
// there are is asked, and not only whether there are any.
export interface Side { of: Predicate; right: boolean }
export interface AskedOf { call: Call; as: 'fact' | 'number'; within: readonly Predicate[]; either: readonly Side[];
  counted?: true }
type At = Omit<AskedOf, 'call'>;

// Every fact and measure a condition reads, through every kind of expression there is (OR-13927). A reader that names
// for itself the kinds it goes into stops at one it does not name, and says nothing of it: a Query that asked itself
// in a count compiled, and overflowed the stack when it was asked (OR-11553). Here a kind not known is an error.
export class ExpressionWalk {
  static asks(p: Predicate | Value): AskedOf[] {
    const out: AskedOf[] = [];
    this.part(p, { as: 'fact', within: [], either: [] }, out);
    return out;
  }
  // What must hold at once in each way a condition can, one side taken of every `or`. Where the ways are more than
  // `most` they are not told apart: one way, of what holds in every one of them, which says less and is never wrong
  // (OR-14298: no way at all had read as a condition that cannot hold).
  static ways<T extends Pick<AskedOf, 'either'>>(asks: readonly T[], most = 64): T[][] {
    const ways: T[][] = [];
    let left: T[][] = [[...asks]];
    while (left.length) {
      if (ways.length + left.length > most) { return [asks.filter(a => !a.either.length)]; }
      left = left.flatMap(w => {
        const of = w.find(a => a.either.length)?.either[0]!.of;
        if (!of) { ways.push(w); return []; }
        return [true, false].map(right => w.filter(a => a.either[0]?.of !== of || a.either[0].right === right)
          .map(a => a.either[0]?.of === of ? { ...a, either: a.either.slice(1) } : a));
      });
    }
    return ways;
  }
  private static part(p: Predicate | Value, at: At, out: AskedOf[]): void {
    switch (p.kind) {
      case 'call': out.push({ call: p, ...at }); return;
      case 'not': this.part(p.value, { ...at, as: 'fact', within: [...at.within, p.value] }, out); return;
      case 'count': this.part(p.of, { ...at, as: 'fact', within: [...at.within, p.of], counted: true }, out); return;
      case 'and': case 'or':
        for (const side of [p.left, p.right]) {
          const either = p.kind === 'or' ? [...at.either, { of: p, right: side === p.right }] : at.either;
          this.part(side, { ...at, as: 'fact', either }, out);
        }
        return;
      case 'compare': case 'arith':
        for (const side of [p.left, p.right]) { this.part(side, { ...at, as: 'number' }, out); }
        return;
      case 'boolean': case 'number': case 'deem': return;
      default: throw new Error(`ExpressionWalk does not know the kind ${JSON.stringify((p as { kind?: unknown }).kind)}`);
    }
  }
}
