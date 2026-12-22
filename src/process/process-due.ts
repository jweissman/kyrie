import { type Call, type Change, type Module, type Predicate, type WorldRule } from 'kyr-lang';
import { ProcessMemo } from './process-memo';
import type { ProcessDue } from './process-view';

// What a process that ends on a day wants by then, read of the rules that end it (OR-10378): "Keep 100 coin for your
// house's creditor. His man comes on the fifth day" is met by no act, only by the day (watch(clock) >= 576) and the
// coin in the purse then (quantity(party, gold) >= 100). The page had said that what it waits on was still to be
// found, at every place, for the whole of an heir's first days.
export class ProcessDues {
  // The first day a rule ends it by, and the coin any that does so asks for; none where anything else would end it
  // (the sea-gate to be mended before the spring tide: the tide is no day to wait for).
  static of(module: Module, id: string, when: Predicate): ProcessDue | undefined {
    return ProcessMemo.of(module, `due|${id}`, () => this.read(module, when));
  }
  private static read(module: Module, when: Predicate): ProcessDue | undefined {
    const ends = this.conjuncts(when).flatMap(p => p.kind === 'not' && p.value.kind === 'call' ? [p.value] : []);
    const by = ends.map(c => this.making(module, c));
    if (!by.length || by.some(rules => !rules?.every(r => this.least(r.when, 'watch', 'clock').length))) {
      return undefined;
    }
    const rules = by.flatMap(r => r ?? []);
    const [watch] = rules.flatMap(r => this.least(r.when, 'watch', 'clock')).toSorted((x, y) => x - y);
    const [coin] = rules.flatMap(r => this.least(r.when, 'quantity', 'gold')).toSorted((x, y) => y - x);
    return watch === undefined ? undefined : { watch, ...coin === undefined ? {} : { coin } };
  }
  // The numbers a condition wants a measure of its last argument to come to, under its ands.
  private static least(p: Predicate, name: string, last: string): number[] {
    if (p.kind === 'and') { return [...this.least(p.left, name, last), ...this.least(p.right, name, last)]; }
    return p.kind === 'compare' && p.operator === '>=' && p.left.kind === 'call' && p.left.name === name
      && p.left.args.at(-1) === last && p.right.kind === 'number' ? [p.right.value] : [];
  }
  // The rules that make this come about, where nothing else does: none where an act would.
  private static making(module: Module, wanted: Call): WorldRule[] | undefined {
    if (module.actions.some(a => a.success.some(e => this.makes(e, wanted)))) { return undefined; }
    const rules = (module.rules ?? []).filter(r => r.effects.some(e => this.makes(e, wanted)));
    return rules.length ? rules : undefined;
  }
  // Whether a change asserts it, a name of the change's own (its actor, its unknowns) standing for anyone.
  private static makes(e: Change, wanted: Call): boolean {
    return e.kind === 'assert' && e.call.name === wanted.name
      && e.call.args.every((x, i) => x === wanted.args[i] || !wanted.args.includes(x));
  }
  private static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
}
