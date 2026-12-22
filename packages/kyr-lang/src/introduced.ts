import { EntityIndex } from './entity-index';
import { ModuleLine } from './module-line';
import type { Change, Entity, WorldDefinition } from './world-definition';

// Who and what comes into a world in play as itself (World.introduce, OR-10482): a definition that declares it after
// all that was declared, made anew, the one it came into as it was, so that a world before it still says what it said.
// Refused, with nothing of it made, where it could not be asked after: an id already someone's, a kind of thing there
// is none of, somewhere within nowhere, or a fact of it that names what is not declared. (A country's own changes are
// not held so: World.apply takes them as they are, as ever.)
type Found = (id: string) => Entity | undefined;
export class Introduced {
  static into<D extends WorldDefinition>(definition: D, entities: readonly Entity[], changes: readonly Change[]): D {
    const all = new Map(entities.map(e => [e.id, e])), had = EntityIndex.of(definition.entities);
    const find = this.find.bind(this, all, had);
    if (all.size !== entities.length) { throw new Error(`Introduced twice: ${entities.map(e => e.id).join(', ')}`); }
    for (const e of entities) {
      if (had.byId.has(e.id)) { throw new Error(`${e.id} is already in the world`); }
      if (!this.kind(definition, had, e.type)) { throw new Error(`${e.id} is a ${e.type}, and there is no such kind`); }
      this.placed(e, find);
    }
    for (const change of changes) { this.named(definition, change, find); }
    const next = { ...definition, entities: [...definition.entities, ...entities] };
    ModuleLine.joined(definition, next);
    return next;
  }
  private static find(all: ReadonlyMap<string, Entity>, had: EntityIndex, id: string): Entity | undefined {
    return all.get(id) ?? had.byId.get(id);
  }
  // A kind the definition lists; or, of one that lists none, one that something is of or that a signature asks for.
  private static kind({ kinds, relations, measures }: WorldDefinition, had: EntityIndex, type: string): boolean {
    if (type === 'entity') { return true; }
    if (kinds) { return kinds.includes(type); }
    return had.typed(type).length > 0
      || [...relations, ...measures].some(s => s.types.some(t => t.split('|').includes(type)));
  }
  // What it is within is a place, and itself within nothing of its own; and a way out of old (exit) joins two places.
  private static placed(e: Entity, find: Found) {
    if (e.exit) { this.place(e, e.exit.origin, find); this.place(e, e.exit.destination, find); }
    const seen = new Set([e.id]);
    for (let p = e.space?.parent; p; p = this.place(e, p, find)) {
      if (seen.has(p)) { throw new Error(`${e.id} is within itself`); }
      seen.add(p);
    }
  }
  // What a place is within, if it is a place.
  private static place(e: Entity, id: string, find: Found): string | undefined {
    const space = find(id)?.space;
    if (!space) { throw new Error(`${e.id} is of ${id}, which is no place`); }
    return space.parent;
  }
  private static named({ relations, measures }: WorldDefinition, { call, kind }: Change, find: Found) {
    // A receipt names its act, not a thing (Call.of).
    if (call.of) { return; }
    const { types } = (kind === 'assert' || kind === 'retract' ? relations : measures).find(s => s.name === call.name) ?? {};
    const unknown = call.args.find((a, i) => !find(a) && !(types?.[i] === 'number' && /^\d+$/.test(a)));
    if (unknown !== undefined) {
      throw new Error(`${call.name}(${call.args.join(', ')}) names ${unknown}, which is not in the world`);
    }
  }
}
