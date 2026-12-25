import { BoundVariables } from './bound-variables';
import { KyrBound } from './kyr-bound';
import type { Operator, Predicate } from './module';
import type { World } from './world';

// A ?variable an act writes by that its Requires finds more than one answer to, and the answers.
export interface Unclear { variable: string; answers: string[] }

// What an act's Requires finds for its changes to be written by (OR-11240): `Requires at(nan, ?p).` and `Retract
// at(nan, ?p).` take Nan from wherever she is, as a Rule of the same condition does, so that a condition means one
// thing wherever it is written. The act had been told as done and the fact kept: its change named `?p` itself. A rule
// fires for each answer its condition has; an act is done once, so one whose changes could be written by two answers
// has no one thing to do. It is not offered, and says which variable and which answers (unclear).
export class ActFinds {
  // The ?variables an act's changes are written by, whether it comes off or not (a guard's own and a count's aside, as
  // BoundVariables.written reads them): read once an act, or a transition.
  private static readonly names = new WeakMap<object, readonly string[]>();
  private static readonly none: Readonly<Record<string, string>> = {};
  // An act as it was last bound, given again for the same answers, so that what is kept by an act stays kept.
  private static readonly made = new WeakMap<Operator, Operator>();
  static written(of: object, changes: unknown): readonly string[] {
    let names = this.names.get(of);
    if (!names) { names = [...new Set(BoundVariables.written(changes))]; this.names.set(of, names); }
    return names;
  }
  // The one answer a condition has for these variables in this world, under the parameters given; or what is unclear
  // of it; or neither, where it does not hold or binds them to nothing.
  static found(world: World, when: Predicate, names: readonly string[], given: Record<string, string> = {}):
    { by?: Readonly<Record<string, string>>; unclear?: Unclear } {
    if (!names.length) { return { by: this.none }; }
    const answers = new Map<string, Record<string, string>>();
    for (const b of world.solve(when, given)) {
      if (names.some(n => b[n] === undefined)) { continue; }
      const own = Object.fromEntries(names.map(n => [n, b[n]!]));
      answers.set(JSON.stringify(own), own);
    }
    const all = [...answers.values()];
    if (all.length < 2) { return { by: all[0] }; }
    const variable = names.find(n => new Set(all.map(b => b[n])).size > 1)!;
    return { unclear: { variable, answers: [...new Set(all.map(b => b[variable]!))] } };
  }
  // The act as this world has it done: the act itself, where nothing it writes is for its Requires to find; none, where
  // that is unclear, or its Requires does not hold. schema: what it was grounded from.
  static of(world: World, act: Operator, schema: Operator = act): Operator | undefined {
    const names = this.written(schema, [schema.success, schema.failure]);
    if (!names.length || act.found) { return act; }
    const { by } = this.found(world, act.requires, names);
    return by && this.bound(act, by);
  }
  // Which of an act's variables is unclear in this world, if one is.
  static unclear(world: World, act: Operator, given: Record<string, string> = {}): Unclear | undefined {
    return act.found ? undefined
      : this.found(world, act.requires, this.written(act, [act.success, act.failure]), given).unclear;
  }
  // An act with what its Requires found written in its condition and its changes, and kept with it (Operator.found): an
  // act that takes its time ends as it was begun.
  static bound(act: Operator, found: Readonly<Record<string, string>>): Operator {
    const was = this.made.get(act);
    if (was && Object.entries(found).every(([k, v]) => was.found![k] === v)) { return was; }
    const own: Operator = { ...act, found: { ...found }, requires: KyrBound.predicate(act.requires, found),
      success: act.success.map(c => KyrBound.change(c, found)),
      failure: act.failure.map(c => KyrBound.change(c, found)) };
    this.made.set(act, own);
    return own;
  }
  // How it is said: ?p may be yard or barn.
  static said({ variable, answers }: Unclear): string { return `${variable} may be ${answers.join(' or ')}`; }
}
