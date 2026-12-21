import { MercyCommands } from './mercy-commands';
import type { Invocation, Transition } from './transition';

// Command Kyr's invocation identity (packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28)
// §6.1, the note's decision 7 and
// success criterion 6): a command selects a declared transition and gives its arguments; it constructs none. Written,
// it is a Mercy act naming the transition and its arguments in its parameters' order (change_thing(party,t__latch_lift,
// t__latch,t__down,t__up)), the same words a grounded act's id is: so the player's command (the page's row, resolved
// to the act it does), an internal command (the act's id, as the engine's own planners send it) and an invocation an
// author writes are one Invocation, read once at the boundary and printed back the same (key).
export class Invocations {
  // The invocation a written command is, against the transitions declared: its transition by name, its arguments
  // bound to the parameters by position. A command of another shape, naming no transition declared or giving the
  // wrong number of arguments, is refused by name.
  static read(declared: readonly Transition[], command: string): Invocation {
    const { step, within } = MercyCommands.read(command);
    if (step.kind !== 'act' || within.length) { throw new Error(`Not an invocation: ${command}`); }
    const t = declared.find(d => d.id === step.verb);
    if (!t) { throw new Error(`invoke: no transition ${step.verb}`); }
    if (t.parameters.length !== step.args.length) {
      throw new Error(`invoke: ${t.id} takes ${t.parameters.length} arguments, not ${step.args.length}`);
    }
    return { transition: t.id, args: Object.fromEntries(t.parameters.map((p, i) => [p.name, step.args[i]!])) };
  }
  // Its identity, written: the transition and its arguments in its parameters' order (an act's id).
  static key(t: Transition, invocation: Invocation): string {
    return `${t.id}(${t.parameters.map(p => invocation.args[p.name]).join(',')})`;
  }
}
