import { EntityIndex, World, type Change, type Entity, type Module, type WorldDelta, type WorldSchema } from 'kyr-lang';

// SPIKE. What construction does to a world: things introduced and retired, and facts changed.
export type WorldOp = { op: 'introduce'; entity: Entity } | { op: 'retire'; id: string } | { op: 'change'; change: Change };
// A step from one world to the next: the ordinary delta of facts and measures, and who came and went, which the
// ordinary delta cannot say.
export interface WorldStep { introduced: readonly Entity[]; retired: readonly Entity[]; facts: WorldDelta }

export class WorldOps {
  // The ops made as one moment: a world of the same line, sharing every relation not written. All or nothing.
  static apply(world: World, ops: readonly WorldOp[]): { world: World; step: WorldStep } {
    const schema: WorldSchema = world.module, byId = EntityIndex.of(schema.entities).byId;
    const introduced = ops.flatMap(o => o.op === 'introduce' ? [o.entity] : []), made = new Set<string>();
    for (const e of introduced) {
      if (byId.has(e.id) || made.has(e.id)) { throw new Error(`${e.id} is there already`); }
      made.add(e.id);
    }
    const gone = new Set(ops.flatMap(o => o.op === 'retire' ? [o.id] : []));
    const retired = [...gone].map(id => {
      const e = byId.get(id);
      if (!e) { throw new Error(`${id} is not there to retire`); }
      const inside = EntityIndex.of(schema.entities).within(id).find(c => !gone.has(c.id));
      if (inside) { throw new Error(`${id} still holds ${inside.id}`); }
      return e;
    });
    const kept = gone.size ? schema.entities.filter(e => !gone.has(e.id)) : schema.entities;
    const entities = introduced.length || gone.size ? [...kept, ...introduced] : schema.entities;
    const changes = [...gone.size ? this.forgotten(world, gone) : [], ...ops.flatMap(o => o.op === 'change' ? [o.change] : [])];
    const next = (entities === schema.entities ? world : world.withModule({ ...schema, entities } as Module)).apply(changes);
    return { world: next, step: { introduced, retired, facts: next.delta(world) } };
  }
  // Every fact and measure that names what is retired, let go with it.
  private static forgotten(world: World, gone: ReadonlySet<string>): Change[] {
    const { relations, measures } = world.view;
    return [...relations.filter(c => c.args.some(a => gone.has(a))).map(call => ({ kind: 'retract' as const, call })),
      ...measures.filter(m => m.call.args.some(a => gone.has(a))).map(m => ({ kind: 'set' as const, call: m.call,
        value: { kind: 'number' as const, value: 0 } }))];
  }
}
