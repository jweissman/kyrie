import type { Module, Operator, Signature, WorldState } from './module';
import { ModuleParser } from './module-parser';
import { ModuleCompiler } from './module-compiler';
import { World } from './world';
import { KyrBound } from './kyr-bound';
import { KyrRest, type KyrFiring } from './kyr-rest';
import { ObservationText } from './observation-text';
import { KyrCoverage } from './kyr-coverage';

// An act a module offers in a world: its id as the interpreter takes it (`take(party)`), its words, its binding.
export interface KyrAct { id: string; label: string; action: string; binding: Record<string, string> }
// What one act did: its words, what it changed, and each rule that fired after it, with why.
export interface KyrTrace { act: string; said?: string; changed: string[]; fired: KyrFiring[]; reached: boolean }
// A text read: the module, or what is wrong with it, at its line where the language knows it.
export type KyrChecked = { module: Module; notes: string[] } | { error: string; line?: number; column?: number };

// Kyr's reference interpreter (OR-2221; doc/design/direction-2026-11-28-kyr-product.md): a module, a World and an act
// to the next World and a trace of why, standing on the language alone and knowing nothing of any host. Its semantics,
// which a host's runtime is held to (doc/authoring/semantics.md):
// - a module begins in the world its Initially changes make, its rules then fired to rest (KyrRest);
// - an act is offered for each binding of its parameters to the module's entities of their types (an `entity`
//   parameter takes any) for which its Requires holds and whose changes the world admits (no count past nothing);
// - an act taken makes its On success changes, bound, as one moment (each If read before any change), then the rules
//   are fired to rest;
// - the goal is reached when the module's Goal holds.
// What only a host can say is not the reference's: an act resolved by a check (Resolve) is never offered, and time,
// dice, fighters and perception are a host's. The interpreter's only intrinsic is where a thing is, `at(entity,
// place)`, which the language's own places and companies are written with, and the kinds those make.
export class KyrInterpreter {
  static readonly intrinsic: Signature[] = [{ name: 'at', types: ['entity', 'place'], exclusive: true }];
  // The kinds the language's own forms make: a Place's, and a Company's.
  static readonly kinds = ['place', 'group'];
  private constructor(readonly module: Module, readonly world: World) {}
  // A module's text read and checked: parsed, its own declarations and the intrinsic joined, and checked as the
  // compiler checks any module.
  static check(text: string): KyrChecked {
    try {
      const parsed = ModuleParser.parse(text);
      const module = { ...parsed, kinds: [...this.kinds.filter(k => !parsed.kinds.includes(k)), ...parsed.kinds],
        relations: [...this.intrinsic.filter(s => !parsed.relations.some(r => r.name === s.name)),
          ...parsed.relations] };
      new ModuleCompiler().validate(module);
      // What of it the reference does not execute, by the statement of coverage (KyrCoverage): run says the same.
      const notes = [...module.actions.filter(a => a.resolve).map(a => `${a.id} is resolved by a check, a host's: not offered`),
        ...KyrCoverage.notes(module)];
      return { module, notes };
    } catch (e) {
      const error = (e as Error).message, at = /Line (\d+), col (\d+)/.exec(error);
      return at ? { error: error.replace(/ ?Line \d+, col \d+:/, '').trim(), line: Number(at[1]), column: Number(at[2]) }
        : { error };
    }
  }
  // A checked module begun: in the world its Initially changes make, or in a world given (a host's, as it begins).
  static start(module: Module, state?: WorldState): KyrInterpreter {
    const begun = state ? new World(module, state) : new World(module).apply(module.initial);
    return new KyrInterpreter(module, KyrRest.settle(begun, module.rules ?? []).world);
  }
  get reached(): boolean { return this.world.test(this.module.goal); }
  // The acts the world offers, in the order the module writes them.
  offered(): KyrAct[] {
    return this.module.actions.filter(a => !a.resolve).flatMap(action => this.bindings(action)
      .filter(b => this.world.test(action.requires, b)
        && this.world.admits(action.success.map(c => KyrBound.change(c, b))))
      .map(binding => ({ id: `${action.id}(${(action.parameters ?? []).map(p => binding[p.name]).join(', ')})`,
        label: ObservationText.render(action.name, this.world, true, binding), action: action.id, binding })));
  }
  // An act taken, by its id or its words: the next interpreter, and what it did.
  take(act: string): { next: KyrInterpreter; trace: KyrTrace } {
    const offered = this.offered(), chosen = offered.find(a => a.id === act || a.label === act);
    if (!chosen) {
      throw new Error(`${act} is not offered here; offered: ${offered.map(a => a.id).join(', ') || 'nothing'}`);
    }
    const action = this.module.actions.find(a => a.id === chosen.action)!;
    const done = this.world.apply(action.success.map(c => KyrBound.change(c, chosen.binding)));
    const rest = KyrRest.settle(done, this.module.rules ?? []);
    const next = new KyrInterpreter(this.module, rest.world);
    return { next, trace: { act: chosen.id, changed: done.changes(this.world), fired: rest.fired, reached: next.reached,
      ...action.report ? { said: ObservationText.render(action.report, done, true, chosen.binding) } : {} } };
  }
  // Every binding of an act's parameters to the entities of their types.
  private bindings(action: Operator): Record<string, string>[] {
    let all: Record<string, string>[] = [{}];
    for (const p of action.parameters ?? []) {
      const of = this.module.entities.filter(e => p.type === 'entity' || e.type === p.type).map(e => e.id);
      all = all.flatMap(b => of.map(id => ({ ...b, [p.name]: id })));
    }
    return all;
  }
}
