import { ModuleLine } from 'kyr-lang';
import type { ArenaAbility, Module } from 'kyr-lang';
import { FieldUse } from './field-use';
import type { Declared } from './creature-declared';

type Entity = Module['entities'][number];
// What a module declares that a creature's projection reads (CreatureDeclared), made of its lists; and, for a
// module joined from one already read (ModuleLine), that one's with what the join appended, read alone (OR-127: each
// module a placement joined had read the world's every entity again; three times on a1's way to the tower, some 13 ms
// of the act). The same as made whole: each list in the order made whole has it, each map and set with the same
// entries, a later entry over an earlier as made whole (test/small/declared-joined; CreatureDeclared.afresh is the
// oracle).
export class DeclaredJoined {
  // The abilities of the catalog, in its order, that are among these (Content.abilities: given by CreatureDeclared, so
  // that this reads nothing of the content itself).
  static abilities: (ids: ReadonlySet<string>) => ArenaAbility[] = DeclaredJoined.none;
  private static none(this: void): ArenaAbility[] { return []; }
  static made(entities: readonly Entity[], relations: Module['relations'], measures: Module['measures']): Declared {
    const base: Declared = { has: new Set(), measures: new Set(), abilityIds: new Set(), declared: [], field: [],
      hostile: [], capabilities: [], items: [], kinds: [], references: new Map(), itemIds: new Set(),
      callings: new Map(), ancestries: new Map() };
    return this.with(base, { entities, relations, measures });
  }
  // A module joined, at any remove, from one whose declarations are read (kept), where its lists hold that one's
  // first: a batch of installs joins each module after the last unread (only the last is projected).
  static of(module: Module, kept: (m: Module) => Declared | undefined): Declared | undefined {
    const near = ModuleLine.nearest(module, kept);
    if (!near) { return undefined; }
    const { from, was } = near;
    const entities = ModuleLine.added(from.entities, module.entities);
    const relations = ModuleLine.added(from.relations, module.relations);
    const measures = ModuleLine.added(from.measures, module.measures);
    if (!entities || !relations || !measures) { return undefined; }
    const made = this.with(was, { entities, relations, measures });
    this.joins.set(made, { from: was, entities });
    return made;
  }
  // Of declarations carried from others (see of): those they were carried from, and the entities added.
  private static readonly joins = new WeakMap<Declared, { from: Declared; entities: readonly Entity[] }>();
  // The entities added to these declarations to make those, where those were carried from these.
  static added(was: Declared, is: Declared): readonly Entity[] | undefined {
    const join = this.joins.get(is);
    return join?.from === was ? join.entities : undefined;
  }
  // These declarations' with those added after them: a new value, the one given unchanged.
  private static with(was: Declared, added: { entities: readonly Entity[];
    relations: readonly Module['relations'][number][]; measures: readonly Module['measures'][number][] }): Declared {
    const { entities } = added, of = DeclaredJoined.typed.bind(DeclaredJoined, entities);
    const abilities = of('ability').map(e => e.id).filter(id => !was.abilityIds.has(id));
    const abilityIds = abilities.length ? new Set([...was.abilityIds, ...abilities]) : was.abilityIds;
    const declared = abilities.length ? DeclaredJoined.abilities(abilityIds) : was.declared;
    const items = of('item');
    return { has: this.union(was.has, added.relations.map(r => r.name)),
      measures: this.union(was.measures, added.measures.map(m => m.name)), abilityIds, declared,
      field: abilities.length ? declared.filter(a => FieldUse.safe(a.id)) : was.field,
      hostile: abilities.length ? declared.filter(a => FieldUse.hostile(a.id) || FieldUse.carries(a.id)
        || FieldUse.looses(a.id)
        || (FieldUse.rite(a.id) || FieldUse.petition(a.id)) && !FieldUse.safe(a.id)) : was.hostile,
      capabilities: [...was.capabilities, ...of('capability')], items: [...was.items, ...items],
      itemIds: this.union(was.itemIds, items.map(e => e.id)), kinds: [...was.kinds, ...of('itemkind')],
      // Each calling by its class, under every id an installation gave it (canon__calling_mage,
      // plongman__calling_mage): a world of many modules has one of each module's, and a module's rules ask for its own
      // (the Imbar author's calling-portability audit: only the last installed had been given).
      callings: this.callings(was.callings, of('callingkind'), 'calling'),
      ancestries: this.callings(was.ancestries, of('ancestrykind'), 'ancestry'),
      references: entities.some(e => e.creatureId) ? new Map([...was.references,
        ...entities.filter(e => e.creatureId).map(e => [e.creatureId!, e.id] as const)]) : was.references };
  }
  private static typed(entities: readonly Entity[], type: string): Entity[] {
    return entities.filter(e => e.type === type);
  }
  private static union(was: ReadonlySet<string>, added: readonly string[]): Set<string> {
    return added.every(x => was.has(x)) ? was as Set<string> : new Set([...was, ...added]);
  }
  private static callings(was: ReadonlyMap<string, string[]>, added: readonly Entity[], prefix: string)
    : Map<string, string[]> {
    if (!added.length) { return was as Map<string, string[]>; }
    const out = new Map(was), named = new RegExp(`^.*__${prefix}_|^${prefix}_`);
    for (const e of added) {
      const id = e.id.replace(named, '');
      out.set(id, [...out.get(id) ?? [], e.id]);
    }
    return out;
  }
}
