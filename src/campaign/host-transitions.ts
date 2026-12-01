import { Transitions, type Operator, type Transition, type World } from 'kyr-lang';

// The host's acts run through Kyr's transition IR (packages/kyr-lang/doc/design/ground-up-kyr.md §5 and §19, step 8;
// success criteria 1 and 6): a family of the kernel's acts is offered by the IR's plan (ground, require, resolve, plan,
// admit) and committed by its commit, not by its Operator's Requires tested and its On success applied. Its Operator
// stays what the act offers (its words, time and cost: the declaration's metadata, decision 5); its meaning is the
// transition's. The first family is the change of a thing by one of its own changes (data/rules/passages.kyr's
// change_thing: the counterweight levered free, a door opened, a latch lifted).
export class HostTransitions {
  static readonly families: ReadonlySet<string> = new Set(['change_thing']);
  // Each schema's transition, made once (a schema is never changed after it is compiled).
  private static readonly made = new WeakMap<Operator, Transition>();
  // Set by a spec (never by the environment): every offer and commit of the family made both ways and compared, the
  // Operator's path the oracle; what was compared, counted.
  static oracle = false;
  static readonly checked = { offered: 0, committed: 0 };
  static of(schema: Operator): Transition | undefined {
    if (!this.families.has(schema.id)) { return undefined; }
    let t = this.made.get(schema);
    if (!t) { t = Transitions.ofOperator(schema); this.made.set(schema, t); }
    return t;
  }
  // Whether the act of this schema under this binding is offered: every phase of the lifecycle but the commit. The
  // oracle beside it, the Operator's path: its Requires under the binding, and its changes admitted.
  static offered(world: World, t: Transition, binding: Record<string, string>, op?: () => Operator): boolean {
    const held = Transitions.available(world, t, binding);
    if (this.oracle && op) {
      this.checked.offered++;
      const was = world.test(t.requires, binding) && world.admits(op().success);
      if (held !== was) { throw new Error(`${t.id}: offered ${held} by its transition, ${was} by its Operator, at ${JSON.stringify(binding)}`); }
    }
    return held;
  }
  // The world after the act: its transition planned and committed, where it is of a family the IR runs; else its
  // Operator's changes applied. Refused at commit, it was offered against another world: an error, as an act the
  // campaign cannot find is.
  static apply(world: World, action: Operator, schema: Operator | undefined, success: boolean): World {
    const t = success && schema && action.bindings ? this.of(schema) : undefined;
    if (!t) { return world.apply(success ? action.success : action.failure); }
    const plan = Transitions.plan(world, t, action.bindings!, {});
    if ('refused' in plan) { throw new Error(`${action.id}: refused at ${plan.refused} as it is committed`); }
    const after = Transitions.commit(world, t, plan).world;
    if (this.oracle) {
      this.checked.committed++;
      if (after.key() !== world.apply(action.success).key()) { throw new Error(`${action.id}: committed otherwise than its Operator`); }
    }
    return after;
  }
}
