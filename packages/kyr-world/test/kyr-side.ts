import type { Change, Module, WorldSchema } from 'kyr-lang';
import type { ModuleDraft } from '../../../src/campaign/module-namespace';
import { Structure, type WorldOp } from '../src';

// SPIKE. What a client of Kyr's rules says of what construction built: the setting's vocabulary, never the meaning of
// the structure. A way's kind and how long it takes, and that a room of a building is indoors.
export class KyrSide {
  static clothed(ops: readonly WorldOp[]): WorldOp[] {
    const made = ops.flatMap(o => o.op === 'introduce' ? [o.entity] : []), stairs = new Set(ops.flatMap(o =>
      o.op === 'change' && o.change.call.name === 'stair' ? [o.change.call.args[0]!] : []));
    const fact = (name: string, ...args: string[]): Change => ({ kind: 'assert', call: Structure.call(name, ...args) });
    const set = (name: string, of: string, value: number): Change => ({ kind: 'set', call: Structure.call(name, of),
      value: { kind: 'number', value } });
    return made.flatMap(e => e.type === 'passage' ? [fact('passageKind', e.id, stairs.has(e.id) ? 'way_stair' : 'way_door'),
      set('travelTime', e.id, 1), set('travelMinutes', e.id, stairs.has(e.id) ? 2 : 1)]
      : e.space?.kind === 'room' ? [fact('indoors', e.id)] : []).map(change => ({ op: 'change' as const, change }));
  }
  // The rules' own kinds of way, named by whoever first makes one (WorldConstructs.passage does the same).
  static ways(has: (id: string) => boolean): WorldOp[] {
    return ['door', 'stair'].filter(k => !has(`way_${k}`)).map(k => ({ op: 'introduce', entity: { id: `way_${k}`, type: 'waykind', name: k } }));
  }
  static changes(ops: readonly WorldOp[]): Change[] { return ops.flatMap(o => o.op === 'change' ? [o.change] : []); }
  static module(id: string, schema: WorldSchema, ops: readonly WorldOp[]): Module {
    return { id, name: id, description: 'Built by plan.', kinds: Structure.kinds.filter(k => k !== 'place' && k !== 'passage'),
      entities: ops.flatMap(o => o.op === 'introduce' ? [o.entity] : []), relations: schema.relations, measures: schema.measures,
      queries: [], initial: this.changes(ops), actions: [], goal: { kind: 'boolean', value: false },
      budget: { kind: 'number', value: 0 } };
  }
  // What was built as an installation's draft, the value ModuleBundle.load comes to from files: none is written.
  static draft(id: string, seed: string, ops: readonly WorldOp[]): ModuleDraft {
    const own = Structure.schema(), module = this.module(id, own, [...this.ways(() => false), ...ops, ...this.clothed(ops)]);
    return { id, seed, imports: [], exports: {}, instance: { module, world: { relations: [], measures: [] }, budget: 0,
      campaign: { schemas: [], actors: [], creatures: [], outcomes: [], pressures: [] } } };
  }
}
