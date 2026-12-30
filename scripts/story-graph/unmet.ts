import { QueryIndex, type Predicate, type Value } from 'kyr-lang';
import { Agenda } from './agenda';
import { Solver } from './solver';
import type { Reaching } from './reaching';

// Why a condition can never hold: each part of it that cannot by itself, read into the queries it asks, to what no act,
// rule or line gives (or, under a not, what nothing ends). Where each part may hold and not all of them at once, that.
export class Unmet {
  private static readonly deepest = 4;
  constructor(private readonly reaching: Reaching) {}
  static readonly together = 'no way to have all of it at once';
  of(when: Predicate): string[] {
    const found = [...new Set(this.parts(when).map(p => Unmet.said(p)))];
    return found.length ? found : this.reaching.may(when) ? [] : [Unmet.together];
  }
  parts(when: Predicate, deep = 0): Predicate[] {
    return Agenda.conjuncts(when).filter(p => !this.reaching.may(p)).flatMap(p => {
      if (p.kind === 'or') { return [...this.parts(p.left, deep), ...this.parts(p.right, deep)]; }
      const query = p.kind === 'call' && QueryIndex.of(this.reaching.world.module, p.name);
      if (!query || deep >= Unmet.deepest) { return [p]; }
      const given = new Map(query.parameters.map((x, i) => [x.name, p.args[i]!]));
      const inner = this.parts(Solver.renamed(query.body, a => given.get(a) ?? a), deep + 1);
      return inner.length ? inner : [p];
    });
  }
  static said(p: Predicate): string {
    switch (p.kind) {
      case 'call': return `${p.name}(${p.args.join(', ')})`;
      case 'not': return `not ${this.said(p.value)}`;
      case 'and': case 'or': return `(${this.said(p.left)} ${p.kind} ${this.said(p.right)})`;
      case 'compare': return `${this.value(p.left)} ${p.operator} ${this.value(p.right)}`;
      default: return String(p.value);
    }
  }
  private static value(v: Value): string {
    return v.kind === 'call' ? this.said(v) : v.kind === 'number' ? String(v.value) : v.kind;
  }
}
