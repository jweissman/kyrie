import { WorldReceipts } from './world-receipts';
import type { Call, Change, Operator, Predicate, Sense, Value } from './module';
import { Senses } from './senses';
import type { Effect } from './parse';
import { World } from './world';
import { EntityIndex } from './entity-index';
import { KyrBound } from './kyr-bound';
import { ActFinds, type Unclear } from './act-finds';

// Kyr's transition IR, its smallest form
// (packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28), §4, §5 and §19's proving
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
type Means = Extract<Step, { kind: 'choice' }>['means'][number];
// How long an act takes, and what it costs a planner (ground-up-kyr.md §5.4: After { clock, duration }, its clocks the
// watch, the minute and the hour of the day): its watches, or a measure read as it is begun (duration: Time
// travelTime(way)); less than a watch, in minutes (Time 2 minutes); or until an hour (Time until hour 6). Said in Kyr
// (`Time …`, `Cost …`), carried by the act's transition, and read by the host only from it (Transitions.takes).
export interface Takes {
  cost: number; watches: number; duration?: Value; minutes?: number; until?: { hour: number; day?: number };
}
// An act that runs over its time under a watch (ground-up-kyr.md §5.4: InterruptWhen, While; lang6-1201): what may
// break it off (until: it stops when this comes to hold, having not held as it began, or something happens where the
// company is), whether it notices more (watchful: anyone coming or going, what is seen there changing), and what holds
// while it runs and not after (meanwhile: a night's sleep is asleep(actor) while it lasts). Said in Kyr (`Interrupted
// when …`, `Watchful.`, `Meanwhile …`), carried by the act's transition, and read by the host only from it
// (Transitions.watch). One that may be broken off and is done by no check comes to its writes by a choice of two
// means, ran its course (while the watch kept: the host's to say, as a check is) or broken off (its failure).
export interface Watching { until?: Predicate; watchful?: true; meanwhile?: Call[] }
export interface Transition {
  id: string; name: string; parameters: { name: string; type: string }[]; requires: Predicate; steps: Step[];
  // Its time and cost (lang5-1201); none said, it takes no time and costs nothing.
  takes?: Takes;
  // The watch it runs under (lang6-1201); none said, nothing breaks it off.
  watch?: Watching;
  // Who says the words after it (lang6-1201 item 3): the one a topic is put to, who answers a question or tells what
  // a recall calls up. Kept with the act as it is committed (the host's CampaignEvent.speaker, the telling's record:
  // OR-2501), and read by every client from there. None said, the words are the company's own.
  speaker?: string;
  // What it was made from: its form (an Operator, an Effect, a Thing's change) and that declaration's id.
  source: { form: string; id: string };
  // The senses its happening reaches whoever is by (the owner's narratology, 1 December: perceptions sensed): a
  // lever's counterweight dropping is heard and seen. None said, it is told whatever the company can sense, as the
  // host's act that says none is (OR-4920: the doer knows what it did); an Action says them (`Perceived by sound.`).
  perceived?: Sense[];
}
// What a player-facing act declares beside its transition (ground-up-kyr.md §16, decision 5: the metadata that is the
// declaration's, not the plan's): who speaks it and its words, whether it is a topic and what it answers, what is told
// when it comes off or does not. With a transition it makes the Operator the host runs. Its time and cost are its
// transition's (Takes), not its offer's.
// latched: its transition holds its own latch (Transitions.latched), which its declaration does not add again.
export type Offer = Omit<Operator, 'id' | 'name' | 'parameters' | 'requires' | 'success' | 'failure' | 'resolve'
  | keyof Timed | keyof Watched | 'speaker'> & { once?: boolean; latched?: true };
// The fields an Operator says its time and cost in, as the host's Operators are written.
type Timed = Pick<Operator, 'cost' | 'time' | 'duration' | 'minutes' | 'until'>;
// The fields an Operator says its watch in.
type Watched = Pick<Operator, 'interrupt' | 'watchful' | 'meanwhile'>;
// What a transition happened as, recorded once it is committed: derived from it, never written by its author (the
// note's early decision 2, as this case decides it). A capability's own events follow it.
export interface TransitionEvent {
  kind: string; transition: string; binding: Record<string, string>; changes: string[]; means?: string;
  // The senses it is perceived by (its transition's), where it says.
  senses?: Sense[];
  capability?: string; detail?: Record<string, number | string>;
}
// What a capability gives back: changes to make and events to emit, never a world it has changed (§4.4: decision 1,
// state stays facts and measures).
export interface CapabilityResult { changes: Change[]; events: Omit<TransitionEvent, 'transition' | 'binding' | 'changes'>[] }
export type Capability = (world: World, args: Record<string, string | number>) => CapabilityResult;
// What runs a transition besides the World: the capabilities installed, and the rolls the host makes.
// A check a means is chosen by (check(actor, lore, dc_fair)) is the host's to make, as a roll is.
// Whether the watch an act ran under kept to its end (Watching) is the host's to say, whose clock runs it; none said,
// it kept (the reference keeps no clock, and nothing breaks an act off there).
export interface TransitionContext { capabilities?: Record<string, Capability>; roll?: (expression: string) => number;
  check?: (call: Call, binding: Record<string, string>) => boolean; kept?: () => boolean }
export type TransitionPhase = 'ground' | 'require' | 'resolve' | 'plan' | 'admit' | 'commit' | 'emit';
// One trace for every transition: the phases it passed, the means it took, and, committed, what it changed and the
// events it emitted; refused, the phase it stopped at.
export interface TransitionTrace {
  transition: string; binding: Record<string, string>; phases: TransitionPhase[]; outcome: 'committed' | 'refused';
  means?: string; changes: string[]; events: TransitionEvent[];
  // Refused at its plan: the ?variable its writes are by that its condition finds more than one answer to (ActFinds).
  unclear?: Unclear;
}
// A command's invocation (Command Kyr's first form, the note's decision 7: it selects and invokes a declared
// transition, and constructs none): invoke(target).
export interface Invocation { transition: string; args: Record<string, string> }
interface Refused { refused: TransitionPhase; phases: readonly TransitionPhase[]; unclear?: Unclear }
export interface Plan { binding: Record<string, string>; changes: Change[]; events: CapabilityResult['events']; means?: string;
  phases: readonly TransitionPhase[] }

export class Transitions {
  // Each act's time, read once an act; and its watch.
  private static readonly timed = new WeakMap<Timed, Takes>();
  private static readonly watched = new WeakMap<Watched, Watching | false>();
  // The condition of the means an act under a watch is done by when the watch kept (Watching): the host's to say.
  static readonly kept: Call = { kind: 'call', name: 'kept', args: [] };
  // A World Kyr act: its parameters, its Requires, and its On success writes; one resolved by a check, a choice of
  // two means, the check's (its success) and otherwise (its failure); its time and cost.
  static ofOperator(op: Operator): Transition {
    return { id: op.id, name: op.name, parameters: op.parameters ?? [], requires: op.requires,
      steps: op.resolve ? [this.resolved(op.resolve, op.success, op.failure)]
        : op.interrupt ? [this.unbroken(op.success, op.failure)] : this.writes(op.success),
      takes: this.takes(op), ...this.watch(op) ? { watch: this.watch(op) } : {}, source: { form: 'Operator', id: op.id },
      ...op.speaker ? { speaker: op.speaker } : {}, ...op.perceived ? { perceived: op.perceived } : {} };
  }
  // Who says the words after an act, as its transition carries it (the one reading of it the host's record takes).
  static speaker(op: Pick<Operator, 'speaker'>): string | undefined { return op.speaker; }
  // An act's watch as its transition carries it (the one reading of it: the host's watch reads this, never the fields
  // it was written in), made once an act; none where it runs under none.
  static watch(op: Watched): Watching | undefined {
    let w = this.watched.get(op);
    if (w === undefined) {
      w = op.interrupt || op.watchful || op.meanwhile?.length ? { ...op.interrupt ? { until: op.interrupt } : {},
        ...op.watchful ? { watchful: true as const } : {}, ...op.meanwhile?.length ? { meanwhile: op.meanwhile } : {} }
        : false;
      this.watched.set(op, w);
    }
    return w || undefined;
  }
  // The fields an Operator says a transition's watch in (the inverse of watch).
  private static watching(watch: Watching | undefined): Watched {
    return { ...watch?.until ? { interrupt: watch.until } : {}, ...watch?.watchful ? { watchful: true } : {},
      ...watch?.meanwhile ? { meanwhile: watch.meanwhile } : {} };
  }
  // One act under a watch that may break it off, done by no check: ran its course while the watch kept, else broken
  // off, each its writes.
  static unbroken(success: readonly Change[], failure: readonly Change[]): Step {
    return { kind: 'choice', means: [{ label: 'ran its course', when: this.kept, steps: this.writes(success) },
      { label: 'broken off', when: { kind: 'boolean', value: true }, steps: this.writes(failure) }] };
  }
  // An act's time and cost as its transition carries them (the one reading of them: the host's clock reads this, never
  // the fields it was written in), made once an act.
  static takes(op: Timed): Takes {
    let t = this.timed.get(op);
    if (!t) {
      t = { cost: op.cost, watches: op.time, ...op.duration ? { duration: op.duration } : {},
        ...op.minutes !== undefined ? { minutes: op.minutes } : {}, ...op.until ? { until: op.until } : {} };
      this.timed.set(op, t);
    }
    return t;
  }
  // The fields an Operator says a transition's time in (the inverse of takes).
  private static timing(takes: Takes = { cost: 0, watches: 0 }): Timed {
    return { cost: takes.cost, time: takes.watches, ...takes.duration ? { duration: takes.duration } : {},
      ...takes.minutes !== undefined ? { minutes: takes.minutes } : {}, ...takes.until ? { until: takes.until } : {} };
  }
  // The same receipt as an ordinary topic, kept in the transition itself (OR-4923).
  static latched(t: Transition, latch: { once?: boolean; answers?: string }, module: string): Transition {
    let { requires, steps } = t;
    if (latch.once) {
      const receipt = WorldReceipts.call(module, t.id);
      requires = { kind: 'and', left: requires, right: { kind: 'not', value: receipt } };
      steps = [...steps, ...this.writes([{ kind: 'assert', call: WorldReceipts.call(module, t.id) }])];
    }
    if (latch.answers) {
      const given: Call = { kind: 'call', name: `answered_${latch.answers}`, args: [] };
      requires = { kind: 'and', left: requires, right: { kind: 'and', left: WorldReceipts.call(module, latch.answers),
        right: { kind: 'not', value: given } } };
      steps = [...steps, ...this.writes([{ kind: 'assert', call: given }])];
    }
    return { ...t, requires, steps };
  }
  static writes(changes: readonly Change[]): Step[] { return changes.map(change => ({ kind: 'write' as const, change })); }
  // One act done by a check, or otherwise: the means its outcome takes, each its writes.
  static resolved(check: Call, success: readonly Change[], failure: readonly Change[]): Step {
    return { kind: 'choice', means: [{ label: 'resolved', when: check, steps: this.writes(success) },
      { label: 'otherwise', when: { kind: 'boolean', value: true }, steps: this.writes(failure) }] };
  }
  // The Operator the host runs for a transition and what its declaration offers (the inverse of ofOperator): its
  // writes its success; a choice resolved by a check its resolve, success and failure. A transition of another shape
  // is not yet an act the host runs, and is refused by name.
  static operator(t: Transition, offer: Offer): Operator {
    const base = { id: t.id, name: t.name, ...offer, ...this.timing(t.takes), ...this.watching(t.watch),
      parameters: t.parameters, requires: t.requires, ...t.speaker ? { speaker: t.speaker } : {},
      ...t.perceived ? { perceived: t.perceived } : {} };
    const written = this.changes(t.steps);
    if (written) { return { ...base, success: written, failure: [] }; }
    const [only] = t.steps;
    if (t.steps.length === 1 && only?.kind === 'choice' && only.means.length === 2) {
      const [by, otherwise] = only.means as [Means, Means];
      const [success, failure] = [this.changes(by.steps), this.changes(otherwise.steps)];
      if (by.when.kind === 'call' && otherwise.when.kind === 'boolean' && otherwise.when.value && success && failure) {
        return by.when.name === 'kept' && !by.when.args.length
          ? { ...base, success, failure } : { ...base, resolve: by.when, success, failure };
      }
    }
    throw new Error(`${t.id}: not yet an act the host runs (its steps are neither writes nor a check's two means)`);
  }
  // A transition with some of its parameters given (a kernel's act for one thing's change), done by the first of the
  // means that holds: one transition, one id and one label however many means it has, the means it was done by told in
  // its trace (the counterweight levered free by brawn or by a crowbar).
  static specialized(t: Transition, given: Record<string, string>, means: { label: string; when: Predicate }[] = []):
    Transition {
    const choice: Step[] = means.length ? [{ kind: 'choice', means: means.map(m => ({ ...m, steps: [] })) }] : [];
    return { ...t, id: `${t.id}(${Object.values(given).join(', ')})`,
      ...t.takes?.duration ? { takes: { ...t.takes, duration: KyrBound.value(t.takes.duration, given) } } : {},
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
  // change), resolve (its means), plan (its writes bound, by its parameters and by what its condition finds: ActFinds;
  // each capability asked for its changes), admit (the World's own invariants: no count past nothing), commit (one
  // moment: each guard read before any change), emit (its event).
  static run(world: World, t: Transition, args: Record<string, string>, context: TransitionContext = {}):
    { world: World; trace: TransitionTrace } {
    const plan = this.plan(world, t, args, context);
    if ('refused' in plan) {
      return { world, trace: { transition: t.id, binding: args, phases: [...plan.phases], outcome: 'refused',
        changes: [], events: [], ...plan.unclear ? { unclear: plan.unclear } : {} } };
    }
    return this.commit(world, t, plan);
  }
  // An act begun under a watch, ended (§5.4: its commit as its watch ends): its condition was read as it was begun,
  // and is not read again once its time has passed (a wait until first light requires the dark it ends in light); its
  // means taken by what the watch came to (context.kept), then planned, admitted and committed. What its condition
  // found is written in it as it was begun (ActFinds.of), for the same reason.
  static ended(world: World, t: Transition, args: Record<string, string>, context: TransitionContext = {}):
    { world: World; trace: TransitionTrace } {
    return this.run(world, { ...t, requires: Transitions.begun }, args, context);
  }
  private static readonly begun: Predicate = { kind: 'boolean', value: true };
  // A plan made against this world committed (its commit and emit phases): a caller that has planned it already, to
  // offer it, commits what it planned rather than planning it again.
  static commit(world: World, t: Transition, plan: Plan): { world: World; trace: TransitionTrace } {
    const binding = plan.binding, next = world.apply(plan.changes), changes = next.changes(world);
    const own: TransitionEvent = { kind: t.source.form, transition: t.id, binding, changes,
      ...plan.means ? { means: plan.means } : {}, ...t.perceived ? { senses: t.perceived } : {} };
    return { world: next, trace: { transition: t.id, binding, phases: [...plan.phases, 'commit', 'emit'],
      outcome: 'committed', ...plan.means ? { means: plan.means } : {}, changes,
      events: [own, ...plan.events.map(e => ({ ...e, transition: t.id, binding, changes }))] } };
  }
  // What of a trace's events is told to a company by the senses it has where it stands (Senses.had: in the dark,
  // everything but sight), as a place's lines are (Senses.told): an event perceived by none of them is not told; one
  // that says no senses is told, as the host tells an act that says none (Senses.reach, ActionParts.told). One filter
  // for what is seen of a place and what is seen of an act.
  static told(events: readonly TransitionEvent[], dark: boolean): TransitionEvent[] {
    return events.filter(e => Senses.reach(e.senses, dark));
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
    const resolved = this.resolve(world, t.steps, binding, context);
    if (!resolved) { return Transitions.refused.resolve; }
    const names = ActFinds.written(this.all(t.steps));
    const { by, unclear } = ActFinds.found(world, t.requires, names, binding);
    if (!by) { return unclear ? { ...Transitions.refused.plan, unclear } : Transitions.refused.plan; }
    const own = names.length ? { ...binding, ...by } : binding;
    const changes: Change[] = [], events: CapabilityResult['events'] = [];
    for (const step of resolved.steps) {
      if (step.kind === 'write') { changes.push(KyrBound.change(step.change, own)); continue; }
      const result = this.capability(step.capability, context)(world, this.terms(step.args, binding, context));
      changes.push(...result.changes); events.push(...result.events.map(e => ({ ...e, capability: step.capability })));
    }
    if (!world.admits(changes)) { return Transitions.refused.admit; }
    return { binding, changes, events, phases: Transitions.planned,
      ...resolved.means ? { means: resolved.means } : {} };
  }
  // A refusal at each phase, with the phases passed before it; made once, as most bindings an offer tries are refused.
  private static readonly planned: readonly TransitionPhase[] = ['ground', 'require', 'resolve', 'plan', 'admit'];
  private static readonly refused: Record<Exclude<TransitionPhase, 'commit' | 'emit'>, Refused> = {
    ground: { refused: 'ground', phases: [] }, require: { refused: 'require', phases: ['ground'] },
    resolve: { refused: 'resolve', phases: ['ground', 'require'] },
    plan: { refused: 'plan', phases: ['ground', 'require', 'resolve'] },
    admit: { refused: 'admit', phases: ['ground', 'require', 'resolve', 'plan'] } };
  private static ground(world: World, t: Transition, args: Record<string, string>): Record<string, string> | undefined {
    const { byId } = EntityIndex.of(world.module.entities);
    for (const p of t.parameters) {
      const id = args[p.name], kind = id === undefined ? undefined : byId.get(id)?.type;
      if (kind === undefined || (p.type !== 'entity' && kind !== p.type)) { return undefined; }
    }
    // Its own parameters alone: an argument it does not take binds nothing in it.
    return Object.keys(args).length === t.parameters.length ? args
      : Object.fromEntries(t.parameters.map(p => [p.name, args[p.name]!]));
  }
  // A choice taken by its first means that holds; a plan with none to take is refused.
  private static resolve(world: World, steps: readonly Step[], binding: Record<string, string>,
    context: TransitionContext = {}): { steps: readonly Exclude<Step, { kind: 'choice' }>[]; means?: string } | undefined {
    if (!steps.some(s => s.kind === 'choice')) { return { steps: steps as Exclude<Step, { kind: 'choice' }>[] }; }
    const out: Exclude<Step, { kind: 'choice' }>[] = [];
    let means: string | undefined;
    for (const step of steps) {
      if (step.kind !== 'choice') { out.push(step); continue; }
      const taken = step.means.find(m => this.holds(world, m.when, binding, context));
      if (!taken) { return undefined; }
      const inner = this.resolve(world, taken.steps, binding, context);
      if (!inner) { return undefined; }
      means = taken.label; out.push(...inner.steps);
    }
    return { steps: out, ...means ? { means } : {} };
  }
  // Every change a plan's steps may write, by whichever means.
  private static all(steps: readonly Step[]): Change[] {
    return steps.flatMap(s => s.kind === 'write' ? [s.change] : s.kind === 'choice'
      ? s.means.flatMap(m => this.all(m.steps)) : []);
  }
  // A plan's steps as the changes they write, where they are writes alone.
  private static changes(steps: readonly Step[]): Change[] | undefined {
    return steps.every(s => s.kind === 'write')
      ? steps.map(s => (s as Extract<Step, { kind: 'write' }>).change) : undefined;
  }
  // A means' condition: a check the host makes, whether a watch kept the host's to say, anything else the World's to
  // read.
  private static holds(world: World, when: Predicate, binding: Record<string, string>, context: TransitionContext):
    boolean {
    if (when.kind === 'call' && when.name === 'kept' && !when.args.length) { return context.kept?.() ?? true; }
    if (when.kind !== 'call' || when.name !== 'check') { return world.test(when, binding); }
    if (!context.check) { throw new Error(`A check (${when.args.join(', ')}) is the host's to make`); }
    return context.check(when, binding);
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
