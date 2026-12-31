import { ComputedRelations } from './computed-relations';
import { type AskedOf, ExpressionWalk } from './expression-walk';
import type { Change, Predicate } from './world-definition';
import type { Operator } from './module';

// The ?variables of a condition: which it binds, which it only compares, and whether what is written by them is bound
// (the module's check: ModuleCompiler).
export class BoundVariables {
  // A condition that compares ?variables nothing in it binds is never true: the comparison reads nothing. Alone,
  // "purse(?m) > quantity(?m, gold)" is false for every dealer; "buysValuables(?m) and purse(?m) > …" binds them.
  // One is bound by a fact asked beside the comparison or around it: what a not or a count finds is its own
  // (AskedOf.within). In a rule's condition, an observation's and a Query's alike (OR-11554).
  static bound(id: string, when: Predicate) {
    const asks = ExpressionWalk.asks(when), found = asks.filter(a => this.finds(a));
    const loose = new Set(asks.filter(a => !this.finds(a)).flatMap(a => a.call.args.filter(v => v.startsWith('?')
      && !found.some(f => f.call.args.includes(v) && f.within.every((w, i) => w === a.within[i])))));
    if (loose.size) { throw new Error(`${id} compares ${[...loose].join(', ')}, which nothing in its condition binds`); }
  }
  // Whether a fact the condition asks, under no not and in no count, finds this variable.
  static found(when: Predicate, variable: string): boolean {
    return ExpressionWalk.asks(when).some(a => !a.within.length && this.finds(a) && a.call.args.includes(variable));
  }
  // `distinct` and `within` test what is bound, and bind nothing (one asked of nothing bound threw mid-pass: the
  // review's A9).
  private static finds(a: AskedOf): boolean { return a.as === 'fact' && !ComputedRelations.has(a.call.name); }
  // What a rule writes is what its condition binds: a variable it did not bind was written as itself, and kept (the
  // architecture review's A9: `Assert marked(?t)` under `at(ann, hall)`, or under `not lit(?t)`, kept marked(?t)).
  static writes(id: string, when: Predicate, effects: Change[]) {
    const bound = this.binds(when);
    for (const v of this.written(effects)) {
      if (!bound.has(v)) { throw new Error(`${id} writes ${v}, which its condition does not bind${this.finding(v, effects)}`); }
    }
  }
  // How to bind it: the fact it takes back asked first (`Retract at(nan, ?p)` said nothing of it: OR-12780).
  private static finding(v: string, effects: readonly Change[]): string {
    const taken = effects.find(c => c.kind === 'retract' && c.call.args.includes(v))?.call;
    return taken ? ` (ask what it takes back first, ${taken.name}(${taken.args.join(', ')}), in its Requires or its when; `
      + 'who comes to a place leaves the last without it)' : '';
  }
  // An act's words say what it was asked for with, its parameters, and never what its condition finds: a stone found by
  // `misplaced(?s, ?q)` was said to the player as "?s, he says" (OR-11861). What is seen after may say it (Observe).
  static unsaid(a: Pick<Operator, 'id' | 'name' | 'report' | 'otherwise' | 'seen'>) {
    const said = [a.name, a.report, a.otherwise, a.seen].find(t => t?.includes('{?'));
    const loose = said && /\{(\?\w+)/.exec(said)?.[1];
    if (loose) {
      throw new Error(`Action ${a.id} says {${loose}}, which an act's words do not bind: only a rule's words, an `
        + `observation's and an ending's say what their condition found (say it where it is seen, \`Observe … {${loose}}\`)`);
    }
  }
  // Every ?variable changes are written by, as often as each is named.
  static written(changes: readonly Change[]): string[] {
    const open = changes.filter(c => !this.closed(c));
    return open.length ? (JSON.stringify(open, BoundVariables.uncounted).match(/"\?[A-Za-z0-9_]+"/g) ?? [])
      .map(v => v.slice(1, -1)) : [];
  }
  // Seen at a glance to name none, as nearly every change is.
  private static closed(c: Change): boolean {
    return !c.makes && !c.call.args.some(a => a.startsWith('?')) && (!('value' in c) || c.value.kind === 'number');
  }
  // What a count names is its own to find (count(…)), and not written: read past, as JSON is written; so too a
  // change's guard (Change.when), which is read, not written.
  private static uncounted(this: void, key: string, value: unknown): unknown {
    return key === 'when' || (value as { kind?: string } | null)?.kind === 'count' ? 0 : value;
  }
  // The variables a condition binds wherever it holds: of an `or`, only those both sides bind.
  static binds(p: Predicate): Set<string> {
    switch (p.kind) {
      case 'call': return new Set(ComputedRelations.has(p.name) ? [] : p.args.filter(a => a.startsWith('?')));
      case 'and': return new Set([...this.binds(p.left), ...this.binds(p.right)]);
      case 'or': { const right = this.binds(p.right); return new Set([...this.binds(p.left)].filter(v => right.has(v))); }
      default: return new Set();
    }
  }
}
