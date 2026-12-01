import type { Change, Operator, Predicate } from './module';
import type { Effect } from './parse';
import { World } from './world';
import { KyrBound } from './kyr-bound';

// Kyr's transition IR, its smallest form (packages/kyr-lang/doc/design/ground-up-kyr.md, §4, §5 and §19's proving
// case): one typed plan that a World act, an Effect's operation and a command's invocation all are, with one lifecycle
// (Transitions.run) and one trace. Beside the present systems, not yet instead of them, but for the reference
// interpreter's acts, which it runs (KyrInterpreter).
// A term an operation is given: a parameter of the transition, a number, or a roll the host is asked for (§2.7: never
// an untyped string whose meaning its position decides).
export type Term = { ref: string } | { number: number } | { roll: string };
// A step of a plan: a write of the World's own (a fact or a measure, the Change the World applies), an operation a
// domain supplies (a capability, by name), or a choice of means, the first whose condition holds being taken (one
// act done by either of two means: never two acts of the same words, the sev-0 of 30 November).
export type Step = { kind: 'write'; change: Change }
  | { kind: 'invoke'; capability: string; args: Record<string, Term> }
  | { kind: 'choice'; means: { label: string; when: Predicate; steps: Step[] }[] };
export interface Transition {
  id: string; name: string; parameters: { name: string; type: string }[]; requires: Predicate; steps: Step[];
  // What it was made from: its form (an Operator, an Effect, a Thing's change) and that declaration's id.
  source: { form: string; id: string };
}
// What a transition happened as, recorded once it is committed: derived from it, never written by its author (the
// note's early decision 2, as this case decides it). A capability's own events follow it.
export interface TransitionEvent {
  kind: string; transition: string; binding: Record<string, string>; changes: string[]; means?: string;
  capability?: string; detail?: Record<string, number | string>;
}
// What a capability gives back: changes to make and events to emit, never a world it has changed (§4.4: decision 1,
// state stays facts and measures).
export interface CapabilityResult { changes: Change[]; events: Omit<TransitionEvent, 'transition' | 'binding' | 'changes'>[] }
export type Capability = (world: World, args: Record<string, string | number>) => CapabilityResult;
// What runs a transition besides the World: the capabilities installed, and the rolls the host makes.
export interface TransitionContext { capabilities?: Record<string, Capability>; roll?: (expression: string) => number }
export type TransitionPhase = 'ground' | 'require' | 'resolve' | 'plan' | 'admit' | 'commit' | 'emit';
// One trace for every transition: the phases it passed, the means it took, and, committed, what it changed and the
// events it emitted; refused, the phase it stopped at.
export interface TransitionTrace {
  transition: string; binding: Record<string, string>; phases: TransitionPhase[]; outcome: 'committed' | 'refused';
  means?: string; changes: string[]; events: TransitionEvent[];
}
// A command's invocation (Command Kyr's first form, the note's decision 7: it selects and invokes a declared
// transition, and constructs none): invoke(target).
export interface Invocation { transition: string; args: Record<string, string> }
interface Refused { refused: TransitionPhase; phases: readonly TransitionPhase[] }
export interface Plan { binding: Record<string, string>; changes: Change[]; events: CapabilityResult['events']; means?: string;
  phases: readonly TransitionPhase[] }

export class Transitions {
  // Each entity's kind, by its id, for a module: what grounds a parameter, made once.
  private static readonly kinds = new WeakMap<object, Map<string, string>>();
  // A World Kyr act: its parameters, its Requires, and its On success writes.
  static ofOperator(op: Operator): Transition {
    return { id: op.id, name: op.name, parameters: op.parameters ?? [], requires: op.requires,
      steps: op.success.map(change => ({ kind: 'write' as const, change })), source: { form: 'Operator', id: op.id } };
  }
  // A transition with some of its parameters given (a kernel's act for one thing's change), done by the first of the
  // means that holds: one transition, one id and one label however many means it has, the means it was done by told in
  // its trace (the counterweight levered free by brawn or by a crowbar).
  static specialized(t: Transition, given: Record<string, string>, means: { label: string; when: Predicate }[] = []):
    Transition {
    const choice: Step[] = means.length ? [{ kind: 'choice', means: means.map(m => ({ ...m, steps: [] })) }] : [];
    return { ...t, id: `${t.id}(${Object.values(given).join(', ')})`,
      parameters: t.parameters.filter(p => given[p.name] === undefined),
      requires: KyrBound.predicate(t.requires, given), steps: [...choice, ...this.bound(t.steps, given)] };
  }
  private static bound(steps: readonly Step[], given: Record<string, string>): Step[] {
    return steps.map(s => s.kind === 'write' ? { kind: 'write', change: KyrBound.change(s.change, given) }
      : s.kind === 'choice' ? { kind: 'choice', means: s.means.map(m => ({ ...m, when: KyrBound.predicate(m.when, given),
        steps: this.bound(m.steps, given) })) } : s);
  }
  // An Effect Kyr operation on one target, by an amount (Heal (2d4) health to ally.): the domain's capability of its
  // kind, invoked with the target and the amount. Only an operation by an amount is represented yet.
  static ofEffect(id: string, effect: Effect): Transition {
    if (!('amount' in effect) || !effect.amount) {
      throw new Error(`${effect.kind}: not yet represented as a transition`);
    }
    const amount: Term = effect.amount.kind === 'literal' ? { number: effect.amount.value }
      : { roll: effect.amount.expression };
    return { id, name: id, parameters: [{ name: 'target', type: 'member' }], requires: { kind: 'boolean', value: true },
      steps: [{ kind: 'invoke', capability: effect.kind, args: { target: { ref: 'target' }, amount } }],
      source: { form: 'Effect', id } };
  }
  // A command: the declared transition it names, its arguments grounded against its parameters, run.
  static invoke(declared: readonly Transition[], world: World, invocation: Invocation, context: TransitionContext = {}):
    { world: World; trace: TransitionTrace } {
    const t = declared.find(d => d.id === invocation.transition);
    if (!t) { throw new Error(`invoke: no transition ${invocation.transition}`); }
    return this.run(world, t, invocation.args, context);
  }
  // The lifecycle: ground (each parameter bound, to an entity of its type), require (its condition, read before any
  // change), resolve (its means), plan (its writes bound, each capability asked for its changes), admit (the World's
  // own invariants: no count past nothing), commit (one moment: each guard read before any change), emit (its event).
  static run(world: World, t: Transition, args: Record<string, string>, context: TransitionContext = {}):
    { world: World; trace: TransitionTrace } {
    const plan = this.plan(world, t, args, context);
    if ('refused' in plan) {
      return { world, trace: { transition: t.id, binding: args, phases: [...plan.phases], outcome: 'refused',
        changes: [], events: [] } };
    }
    return this.commit(world, t, plan);
  }
  // A plan made against this world committed (its commit and emit phases): a caller that has planned it already, to
  // offer it, commits what it planned rather than planning it again.
  static commit(world: World, t: Transition, plan: Plan): { world: World; trace: TransitionTrace } {
    const binding = plan.binding, next = world.apply(plan.changes), changes = next.changes(world);
    const own: TransitionEvent = { kind: t.source.form, transition: t.id, binding, changes,
      ...plan.means ? { means: plan.means } : {} };
    return { world: next, trace: { transition: t.id, binding, phases: [...plan.phases, 'commit', 'emit'],
      outcome: 'committed', ...plan.means ? { means: plan.means } : {}, changes,
      events: [own, ...plan.events.map(e => ({ ...e, transition: t.id, binding, changes }))] } };
  }
  // Whether it would commit, without committing it: every phase but the commit.
  static available(world: World, t: Transition, args: Record<string, string>, context: TransitionContext = {}):
    boolean {
    return !('refused' in this.plan(world, t, args, context));
  }
  static plan(world: World, t: Transition, args: Record<string, string>, context: TransitionContext):
    Plan | Refused {
    const binding = this.ground(world, t, args);
    if (!binding) { return Transitions.refused.ground; }
    if (!world.test(t.requires, binding)) { return Transitions.refused.require; }
    const resolved = this.resolve(world, t.steps, binding);
    if (!resolved) { return Transitions.refused.resolve; }
    const changes: Change[] = [], events: CapabilityResult['events'] = [];
    for (const step of resolved.steps) {
      if (step.kind === 'write') { changes.push(KyrBound.change(step.change, binding)); continue; }
      const result = this.capability(step.capability, context)(world, this.terms(step.args, binding, context));
      changes.push(...result.changes); events.push(...result.events.map(e => ({ ...e, capability: step.capability })));
    }
    if (!world.admits(changes)) { return Transitions.refused.admit; }
    return { binding, changes, events, phases: Transitions.planned,
      ...resolved.means ? { means: resolved.means } : {} };
  }
  // A refusal at each phase, with the phases passed before it; made once, as most bindings an offer tries are refused.
  private static readonly planned: readonly TransitionPhase[] = ['ground', 'require', 'resolve', 'plan', 'admit'];
  private static readonly refused: Record<'ground' | 'require' | 'resolve' | 'admit', Refused> = {
    ground: { refused: 'ground', phases: [] }, require: { refused: 'require', phases: ['ground'] },
    resolve: { refused: 'resolve', phases: ['ground', 'require'] },
    admit: { refused: 'admit', phases: ['ground', 'require', 'resolve', 'plan'] } };
  private static ground(world: World, t: Transition, args: Record<string, string>): Record<string, string> | undefined {
    let kinds = this.kinds.get(world.module);
    if (!kinds) {
      kinds = new Map(world.module.entities.map(e => [e.id, e.type]));
      this.kinds.set(world.module, kinds);
    }
    for (const p of t.parameters) {
      const id = args[p.name], kind = id === undefined ? undefined : kinds.get(id);
      if (kind === undefined || (p.type !== 'entity' && kind !== p.type)) { return undefined; }
    }
    // Its own parameters alone: an argument it does not take binds nothing in it.
    return Object.keys(args).length === t.parameters.length ? args
      : Object.fromEntries(t.parameters.map(p => [p.name, args[p.name]!]));
  }
  // A choice taken by its first means that holds; a plan with none to take is refused.
  private static resolve(world: World, steps: readonly Step[], binding: Record<string, string>):
    { steps: readonly Exclude<Step, { kind: 'choice' }>[]; means?: string } | undefined {
    if (!steps.some(s => s.kind === 'choice')) { return { steps: steps as Exclude<Step, { kind: 'choice' }>[] }; }
    const out: Exclude<Step, { kind: 'choice' }>[] = [];
    let means: string | undefined;
    for (const step of steps) {
      if (step.kind !== 'choice') { out.push(step); continue; }
      const taken = step.means.find(m => world.test(m.when, binding));
      if (!taken) { return undefined; }
      const inner = this.resolve(world, taken.steps, binding);
      if (!inner) { return undefined; }
      means = taken.label; out.push(...inner.steps);
    }
    return { steps: out, ...means ? { means } : {} };
  }
  private static capability(name: string, context: TransitionContext): Capability {
    const found = context.capabilities?.[name];
    if (!found) { throw new Error(`No capability ${name} is installed`); }
    return found;
  }
  private static terms(args: Record<string, Term>, binding: Record<string, string>, context: TransitionContext):
    Record<string, string | number> {
    return Object.fromEntries(Object.entries(args).map(([k, t]) => [k, 'ref' in t ? binding[t.ref] ?? t.ref
      : 'number' in t ? t.number : this.rolled(t.roll, context)]));
  }
  private static rolled(expression: string, context: TransitionContext): number {
    if (!context.roll) { throw new Error(`A roll of ${expression} is the host's to make`); }
    return context.roll(expression);
  }
}
