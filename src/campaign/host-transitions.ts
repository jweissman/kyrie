import { ActFinds, Transitions, type Invocation, type Operator, type Transition, type TransitionContext, type World }
  from 'kyr-lang';
import { SpellActs } from '../record/spell-act';

// The host's acts run through Kyr's transition IR
// (packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28) §5 and §19, step 8;
// success criteria 1 and 6): a family of the kernel's acts is offered by the IR's plan (ground, require, resolve, plan,
// admit) and committed by its commit, not by its Operator's Requires tested and its On success applied. Its Operator
// stays what the act offers (its words, time and cost: the declaration's metadata, decision 5); its meaning is the
// transition's. The first family is the change of a thing by one of its own changes (data/rules/passages.kyr's
// change_thing: the counterweight levered free, a door opened, a latch lifted). The second is talk: a topic asked and
// an answer given to a question put (Operator.topic, Operator.answers, as the language lowers them: PutQuestions,
// Transitions.latched), a check it is done by (a lie, a thing recalled) its transition's choice of two means.
export class HostTransitions {
  static readonly families: ReadonlySet<string> = new Set(['change_thing']);
  // The family a schema (or an act grounded from it) is of, where the IR runs it: change_thing by its schema's id; talk
  // by what its declaration is.
  static family(op: Operator): string | undefined {
    const schema = op.schema ?? op.id;
    return this.families.has(schema) ? schema : op.topic || op.answers ? 'talk' : undefined;
  }
  // Each schema's transition, made once (a schema is never changed after it is compiled).
  private static readonly made = new WeakMap<Operator, Transition>();
  // Set by a spec (never by the environment): every offer and commit of the family made both ways and compared, the
  // Operator's path the oracle; what was compared, counted.
  static oracle = false;
  private static asked = 0;
  static readonly checked = { offered: 0, committed: 0 };
  // The same, by family.
  static readonly checkedBy = new Map<string, { offered: number; committed: number }>();
  private static count(op: Operator, what: 'offered' | 'committed', family = this.family(op)!) {
    this.checked[what]++;
    const by = this.checkedBy.get(family) ?? { offered: 0, committed: 0 };
    by[what]++;
    this.checkedBy.set(family, by);
  }
  static of(schema: Operator): Transition | undefined {
    if (!this.family(schema)) { return undefined; }
    let t = this.made.get(schema);
    if (!t) { t = Transitions.ofOperator(schema); this.made.set(schema, t); }
    return t;
  }
  // An act done by a check is offered as the Operator's path offered it, by what comes of it coming off: the check is
  // made as it is done, never as it is offered.
  // The same of a watch: kept, as it is offered; broken off, an act that did not come off.
  private static readonly offering: TransitionContext = { check: HostTransitions.came, kept: HostTransitions.came };
  private static readonly missed: TransitionContext = { check: HostTransitions.failed, kept: HostTransitions.failed };
  private static came(this: void): boolean { return true; }
  private static failed(this: void): boolean { return false; }
  // Whether the act of this schema under this binding is offered: every phase of the lifecycle but the commit. The
  // oracle beside it, the Operator's path: its Requires under the binding, and its changes admitted.
  static offered(world: World, t: Transition, binding: Record<string, string>, op?: () => Operator): boolean {
    const held = Transitions.available(world, t, binding, this.offering) && ++this.asked % 40 !== 0;
    if (this.oracle && op) {
      const made = op();
      this.count(made, 'offered');
      const own = world.test(t.requires, binding) ? ActFinds.of(world, made) : undefined;
      const was = !!own && world.admits(own.success);
      if (held !== was) { throw new Error(`${t.id}: offered ${held} by its transition, ${was} by its Operator, at ${JSON.stringify(binding)}`); }
    }
    return held;
  }
  // The invocation an act of the family is (Command Kyr's identity, decision 7: invoke(transition, args)), whoever
  // sent it: the page's row, a runner's line and an engine's own command all come to the same act, and so the same
  // invocation; an author writes it as the act's id (Invocations.read). None for an act of another family.
  static invocation(op: Operator): Invocation | undefined {
    return this.family(op) && op.bindings ? { transition: op.schema ?? op.id, args: op.bindings } : undefined;
  }
  // The world after the act: its transition planned and committed, where it is of a family the IR runs; else its
  // Operator's changes applied. One done by a check commits the means its outcome took (the host made the check); one
  // that may be broken off and is done by none commits through its transition as its watch ends (ended). Refused at
  // commit, it was offered against another world: an error, as an act the campaign cannot find is.
  // One a spell is tried for (SpellActs: Knock at a lock) is done with a skill nobody has, which its transition would
  // refuse: its Operator's changes, as it was offered.
  static apply(world: World, action: Operator, schema: Operator | undefined, success: boolean): World {
    if (SpellActs.cast(action)?.tried) { return world.apply(success ? action.success : action.failure); }
    if (!action.resolve && Transitions.watch(action)?.until) { return this.ended(world, action, success); }
    const t = schema && (success || schema.resolve) ? this.of(schema) : undefined;
    const invocation = t && this.invocation(action);
    const changes = success ? action.success : action.failure;
    if (!t || !invocation) { return world.apply(changes); }
    const { world: after, trace } = Transitions.invoke([t], world, invocation, success ? this.offering : this.missed);
    if (trace.outcome === 'refused') { throw new Error(`${action.id}: refused as it is committed (passed: ${trace.phases.join(', ') || 'none'})`); }
    if (this.oracle) {
      this.count(action, 'committed');
      if (after.key() !== world.apply(changes).key()) { throw new Error(`${action.id}: committed otherwise than its Operator`); }
    }
    return after;
  }
  // Who said the words after an act, for its event's record: its transition's.
  static spoken(action: Operator): { speaker?: string } {
    const speaker = Transitions.speaker(action);
    return speaker ? { speaker } : {};
  }
  // An act under a watch that may break it off, done by no check, committed as the watch ends (lang6-1201 item 2):
  // by its own transition, made from the act as it was begun (its guards read then: Guards.settled), its condition
  // read then too (Transitions.ended), by the means the watch came to: ran its course, or broken off, its failure.
  private static ended(world: World, action: Operator, success: boolean): World {
    const t = Transitions.ofOperator(action);
    const context = success ? this.offering : this.missed;
    const { world: after, trace } = Transitions.ended(world, t, action.bindings ?? {}, context);
    if (trace.outcome === 'refused') {
      throw new Error(`${action.id}: refused as its watch ends (passed: ${trace.phases.join(', ') || 'none'})`);
    }
    if (this.oracle) {
      this.count(action, 'committed', 'watch');
      if (after.key() !== world.apply(success ? action.success : action.failure).key()) {
        throw new Error(`${action.id}: ended otherwise than its Operator`);
      }
    }
    return after;
  }
}
