import type { Call, Module, Signature, WorldState } from './module';
import type { ActionIdentity } from './action-identity';
import { ModuleParser } from './module-parser';
import { ModuleCompiler } from './module-compiler';
import { World } from './world';
import { Transitions, type Plan, type Transition } from './transition';
import { ActFinds, type Unclear } from './act-finds';
import { WayLaws } from './way-laws';
import { KyrRest, type KyrFiring } from './kyr-rest';
import { ObservationText } from './observation-text';
import { KyrCoverage } from './kyr-coverage';
import { KyrObservations, type KyrSeen } from './kyr-observations';
import { KyrObjectives, type KyrAim } from './kyr-objectives';
import { KyrBound } from './kyr-bound';
import { KyrD20, type KyrDice } from './kyr-dice';

// An act a module offers in a world: its id as the interpreter takes it (`take(party)`), its words, its binding.
export interface KyrAct { id: string; label: string; action: string; binding: Record<string, string> }
// What one act did: its words, what it changed, and each rule that fired after it, with why.
// identity: the act committed, by its one identity (OR-7968), as the host's event and receipt record it.
export interface KyrTrace {
  act: string; identity?: ActionIdentity; said?: string; changed: string[]; fired: KyrFiring[]; reached: boolean;
  // An act resolved by a check: whether it came off.
  came?: 'off' | 'not off';
}
// A text read: the module, or what is wrong with it, at its line where the language knows it.
export type KyrChecked = { module: Module; notes: string[] } | { error: string; line?: number; column?: number };

// Kyr's reference interpreter (OR-2221;
// packages/kyr-lang/doc/design/direction-2026-11-28-kyr-product.md (archived: docs-prune-2026-12-28)): a module, a
// World and an act to the next World and a trace of why, standing on the language alone and knowing nothing of any
// host. Its semantics, which a host's runtime is held to (packages/kyr-lang/doc/reference/semantics.md): - a module
// begins in the world its Initially changes make, its rules read once and settling rules repeated (KyrRest);
// - an act is offered for each
// binding of its parameters to the module's entities of their types (an `entity` parameter takes any) for which its
// Requires holds and whose changes the world admits (no count past nothing); - an act taken is its transition committed
// (Transitions): its On success changes, bound, made as one moment (each If read before any change), then the rules are
// read once and settling rules repeated; - the goal is reached when the module's Goal holds;
// - a company perceives the module's observations
// where it stands, and learns what they teach (KyrObservations: by their senses, against a difficulty, noticed by a
// capability; lang5-1201), and holds the objectives whose condition holds (KyrObjectives); - an act resolved by a check
// (`Resolve check(…)`) is offered as any act is, and taken, comes off or not by the dice (KyrDice, a port), its On
// success or its On failure made. What only a host can say is not the reference's: an act resolved by anything else (a
// fight, a purchase, a spell) is never offered, and time, fighters and what is near a thing (the setting's relations)
// are a host's. The interpreter's only intrinsic is where a thing is, `at(entity,
// place)`, which the language's own places and companies are written with, and the kinds those make.
export class KyrInterpreter {
  static readonly intrinsic: Signature[] = [{ name: 'at', types: ['entity', 'place'], exclusive: true }];
  // What an act may be resolved by that the reference makes: a check, by a company, with what it tries (a capability,
  // a skill: the module's to declare), against how hard (a difficulty, the module's), its outcome the dice's (KyrDice).
  static readonly capabilities: Signature[] = [{ name: 'check', types: ['group', 'entity', 'entity'], exclusive: false }];
  // The kinds the language's own forms make: a Place's, and a Company's.
  static readonly kinds = ['place', 'group'];
  // Each act of the module the reference offers, as a transition (Transitions.ofOperator), made once a module. One
  // resolved by a check is offered where it would come off (its Requires holds, its success's changes admitted); which
  // it does is drawn as it is taken.
  private static readonly made = new WeakMap<Module, Transition[]>();
  // What it offers, each with the plan its transition made to offer it, kept for take to commit: the world is fixed.
  private offers?: { act: KyrAct; t: Transition; plan: Plan }[];
  // dice: what a check comes off by; attempts: how many times each act (by its identity) has been taken in this run.
  private constructor(readonly module: Module, readonly world: World, private readonly dice: KyrDice = KyrD20.own,
    private readonly attempts: ReadonlyMap<string, number> = new Map()) {}
  // The acts the reference offers: those done by their writes, and those resolved by a check; not one resolved by
  // anything else, a host's.
  static offers(a: { resolve?: Call }): boolean { return !a.resolve || a.resolve.name === 'check'; }
  private get transitions(): Transition[] {
    let made = KyrInterpreter.made.get(this.module);
    if (!made) {
      made = this.module.actions.filter(a => KyrInterpreter.offers(a)).map(a => Transitions.ofOperator(a));
      KyrInterpreter.made.set(this.module, made);
    }
    return made;
  }
  // A module's text read and checked: parsed, its own declarations and the intrinsic joined, and checked as the
  // compiler checks any module.
  static check(text: string): KyrChecked {
    try {
      const parsed = ModuleParser.parse(text);
      const module = { ...parsed, kinds: [...this.kinds.filter(k => !parsed.kinds.includes(k)), ...parsed.kinds],
        relations: [...this.intrinsic.filter(s => !parsed.relations.some(r => r.name === s.name)),
          ...parsed.relations] };
      new ModuleCompiler(this.capabilities).validate(module);
      // What of it the reference does not execute, by the statement of coverage (KyrCoverage): run says the same.
      const notes = [...module.actions.filter(a => !this.offers(a))
        .map(a => `${a.id} is resolved by ${a.resolve!.name}, a host's: not offered`),
        ...KyrCoverage.notes(module)];
      return { module, notes };
    } catch (e) {
      const error = (e as Error).message, at = /Line (\d+), col (\d+)/.exec(error);
      return at ? { error: error.replace(/ ?Line \d+, col \d+:/, '').trim(), line: Number(at[1]), column: Number(at[2]) }
        : { error };
    }
  }
  // A checked module begun: in the world its Initially changes make, or in a world given (a host's, as it begins); its
  // checks made by the dice given, else the reference's own.
  static start(parsed: Module, state?: WorldState, dice: KyrDice = KyrD20.own): KyrInterpreter {
    const module = WayLaws.lower(parsed);
    const begun = state ? new World(module, state) : new World(module).apply(module.initial);
    return new KyrInterpreter(module, KyrRest.settle(begun, module.rules ?? []).world, dice);
  }
  get reached(): boolean { return this.world.test(this.module.goal); }
  // The acts the world offers, in the order the module writes them.
  // Each is a transition's, available where its lifecycle would commit it (Transitions.available).
  offered(): KyrAct[] { return this.planned().map(o => o.act); }
  private planned(): { act: KyrAct; t: Transition; plan: Plan }[] {
    return this.offers ??= this.transitions.flatMap(t => this.bindings(t).flatMap(binding => {
      const plan = Transitions.plan(this.world, t, binding, KyrInterpreter.offering);
      return 'refused' in plan ? [] : [{ t, plan, act: { id: KyrInterpreter.id(t, binding),
        label: ObservationText.render(t.name, this.world, true, binding), action: t.id, binding } }];
    }));
  }
  // What a company perceives where it stands, by day or in the dark, and the facts that teaches it that it did not
  // know (KyrObservations): the court's reading of the module's Observations, which the host's is held to
  // (test/observations-court).
  perceived(actor: string, dark = false): { seen: KyrSeen[]; taught: string[] } {
    const seen = KyrObservations.read(this.world, actor, dark);
    return { seen, taught: KyrObservations.taught(this.world, actor, seen) };
  }
  // The aims the world holds, in the module's order (KyrObjectives).
  aims(): KyrAim[] { return KyrObjectives.held(this.world); }
  // The same company having learned what it perceives: the next interpreter, all rules read once and settling rules repeated.
  learn(actor: string, dark = false): KyrInterpreter {
    const { taught } = this.perceived(actor, dark);
    if (!taught.length) { return this; }
    return new KyrInterpreter(this.module, KyrRest.settle(this.world.apply(KyrObservations.learned(actor, taught)),
      this.module.rules ?? []).world, this.dice, this.attempts);
  }
  // An act taken, by its id or its words: the next interpreter, and what it did.
  take(act: string): { next: KyrInterpreter; trace: KyrTrace } {
    const offers = this.planned(), offer = offers.find(o => o.act.id === act || o.act.label === act);
    if (!offer) {
      const unclear = this.unclear(act), why = unclear ? `: ${ActFinds.said(unclear)}` : '';
      throw new Error(`${act} is not offered here${why}; offered: ${offers.map(o => o.act.id).join(', ') || 'nothing'}`);
    }
    const chosen = offer.act;
    const action = this.module.actions.find(a => a.id === chosen.action)!;
    // Its transition run through the one lifecycle (a check's outcome drawn by the dice, its means planned again by
    // it), then all rules read once and settling rules repeated.
    const attempt = this.attempts.get(chosen.id) ?? 0;
    const plan = action.resolve ? Transitions.plan(this.world, offer.t, chosen.binding,
      { check: this.drawn.bind(this, chosen, attempt) }) : offer.plan;
    if ('refused' in plan) { throw new Error(`${chosen.id}: its outcome is refused at ${plan.refused}`); }
    const { world: done, trace } = Transitions.commit(this.world, offer.t, plan);
    // What it says: its Result, or where a check did not come off, its Otherwise.
    const said = action.resolve && plan.means !== 'resolved' ? action.otherwise : action.report;
    const rest = KyrRest.settle(done, this.module.rules ?? []);
    const next = new KyrInterpreter(this.module, rest.world, this.dice,
      action.resolve ? new Map([...this.attempts, [chosen.id, attempt + 1]]) : this.attempts);
    return { next, trace: { act: chosen.id, ...action.identity ? { identity: action.identity } : {},
      ...action.resolve ? { came: plan.means === 'resolved' ? 'off' as const : 'not off' as const } : {},
      changed: trace.changes, fired: rest.fired, reached: next.reached,
      ...said ? { said: ObservationText.render(said, done, true, chosen.binding) } : {} } };
  }
  // Which ?variable keeps an act, by its id, from being offered, its condition finding more than one answer to it.
  private unclear(act: string): Unclear | undefined {
    for (const t of this.transitions) {
      for (const binding of this.bindings(t).filter(b => KyrInterpreter.id(t, b) === act)) {
        const plan = Transitions.plan(this.world, t, binding, KyrInterpreter.offering);
        if ('refused' in plan) { return plan.unclear; }
      }
    }
    return undefined;
  }
  private static id(t: Transition, binding: Record<string, string>): string {
    return `${t.id}(${t.parameters.map(p => binding[p.name]).join(', ')})`;
  }
  // Offered, a check is supposed to come off: which it does is the dice's, as it is taken.
  // A check drawn by the dice, for an act and its attempt, bound as it is taken.
  private drawn(act: KyrAct, attempt: number, call: Call): boolean {
    return this.dice.check(act.id, attempt, KyrBound.call(call, act.binding));
  }
  private static supposed(): boolean { return true; }
  private static readonly offering = { check: KyrInterpreter.supposed };
  // Every binding of an act's parameters to the entities of their types, those made since the start among them.
  private bindings(action: Transition): Record<string, string>[] {
    let all: Record<string, string>[] = [{}];
    for (const p of action.parameters) {
      const of = this.world.module.entities.filter(e => p.type === 'entity' || e.type === p.type).map(e => e.id);
      all = all.flatMap(b => of.map(id => ({ ...b, [p.name]: id })));
    }
    return all;
  }
}
