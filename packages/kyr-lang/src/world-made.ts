import { EntityIndex } from './entity-index';
import { KyrBound } from './kyr-bound';
import { PlaceFacts } from './place-facts';
import type { World } from './world';
import type { Change, Making, WorldDefinition } from './world-definition';

// What an act makes (Make { … }: Makings), come into the world as the act's changes are applied (World.apply): brought
// in as itself (World.introduce), with its facts, and what follows of a place from what it is within, by the one
// reading of that (PlaceFacts). Its id is the making's name, what it was made of (the act's bindings) and which time
// this is, the count its change keeps: the same when the act is done again after it is undone, or replayed, and
// another's for the next.
export class WorldMade {
  // What a making's own names begin with, which no id does: a name of its own is never taken for someone's.
  static readonly mark = '+';
  // Each name in a making written as another: an id by id, a kind by kind, a change by change.
  static through(m: Making, id: (id: string) => string, change: (c: Change) => Change,
    kind?: (kind: string) => string): Making {
    return { changes: m.changes.map(change), entities: m.entities.map(e => ({ ...e, id: id(e.id),
      type: kind?.(e.type) ?? e.type, name: this.said(e.name, id),
      ...e.space?.parent ? { space: { ...e.space, parent: id(e.space.parent) } } : {},
      ...e.alias ? { alias: { name: this.said(e.alias.name, id), until: id(e.alias.until) } } : {} })) };
  }
  private static said(text: string, id: (id: string) => string): string {
    return text.replace(/\{(\+?\w+)\}/g, (_, name: string) => `{${id(name)}}`);
  }
  // Everything these changes write, what they make's facts among them: who asks what an act writes asks this.
  static written<C extends Change>(changes: readonly C[]): readonly (C | Change)[] {
    return changes.some(c => c.makes) ? changes.flatMap(c => [c, ...c.makes?.changes ?? []]) : changes;
  }
  static bound(m: Making, b: Readonly<Record<string, string>>): Making {
    return this.through(m, id => b[id] ?? id, c => KyrBound.change(c, b));
  }
  // Whether every place of it can be where it would be (World.admits): an act that could not make it is not offered.
  static fits(world: World<WorldDefinition>, m: Making): boolean {
    const { byId } = EntityIndex.of(world.module.entities);
    return m.entities.every(({ space }) => !space?.parent || space.parent.startsWith(this.mark)
      || (at => !!at && PlaceFacts.holds(at.kind, space.kind))(byId.get(space.parent)?.space));
  }
  // The world with everything these changes, just made in it, make.
  static come<D extends WorldDefinition>(world: World<D>, changes: readonly Change[]): World<D> {
    return changes.reduce((now, c) => c.makes ? this.made(now, c.call, c.makes) : now, world);
  }
  private static made<D extends WorldDefinition>(world: World<D>, { name, args, kind }: Change['call'], m: Making):
    World<D> {
    const time = world.number({ kind, name, args });
    const { entities, changes } = this.bound(m, Object.fromEntries(m.entities.map(({ id }) =>
      [id, [name, id.slice(this.mark.length), ...args, time].join('__')])));
    const own = new Map(entities.map(e => [e.id, e])), had = EntityIndex.of(world.module.entities).byId;
    const follows = entities.flatMap(e => PlaceFacts.of(world.module.relations, e, id => own.get(id) ?? had.get(id)));
    return world.introduce(entities, [...changes, ...follows]);
  }
}
