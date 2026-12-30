import { ModuleWriter, World, type Change, type Module } from 'kyr-lang';
import type { CreatureGenerationContext } from '../content';
import type { Creature } from '../creature';
import type { ItemCatalog } from '../item-catalog';
import type { CreatureEntry, LifeMaker, LivesDomain, LivesInstance, LivingGroup } from './lives';

// Lives where no rules are installed (src/ports/lives.ts): somebody is an id and a name, alive and able to act for as
// long as they are there. The world is told whose they are, that they are awake, which company is the player's and
// that it is able, each only where the world has the word. The record still has the d20 game's shape, its numbers the
// least each may be, for that is the only record the runtime's types know.
export class PlainLives implements LivesDomain {
  private static readonly bindings = new WeakMap<Module, { of: number; by: Map<string, string> }>();
  static readonly domain: LivesDomain = new PlainLives();
  readonly needs = [];
  readonly reads = ['memberOf', 'awake', 'company', 'able', 'dead', 'joinedAs'];
  // The names the player gives them, one each.
  chosen(draft: { instance: LivesInstance }, party: CreatureGenerationContext[]): void {
    const { actors, creatures } = draft.instance.campaign!, { members } = actors.find(a => a.player)!;
    if (party.length !== members.length) { throw new Error(`Choose ${members.length} companions`); }
    const names = party.map(c => c.name?.trim() ?? '');
    if (new Set(names.map(n => n.toLowerCase())).size !== names.length) {
      throw new Error('Give each companion a distinct name');
    }
    for (const [i, name] of names.entries()) {
      // A name is written into the world's text as a name.
      if (!name || /[{}"\\]/.test(name)) { throw new Error(`A name may not be empty, or have braces, quotes or a backslash: ${name}`); }
      const entry = creatures.find(c => c.id === members[i])!;
      entry.context = { ...entry.context, name };
      const entity = draft.instance.module.entities.find(e => e.creatureId === entry.id);
      if (entity) { entity.name = name; }
    }
  }
  outfits(): void { /* They come with nothing. */ }
  maker(): LifeMaker { return { make: PlainLives.made }; }
  taken(creature: Creature): Creature {
    if (!creature.id || !creature.name) { throw new Error('Somebody needs an id and a name'); }
    return creature;
  }
  allowed(next: Creature, previous: Creature): void {
    if (this.taken(next).name !== previous.name) { throw new Error(`${previous.name} cannot become another`); }
  }
  told(world: World, actors: LivingGroup[]): World {
    const changes = this.changes(world, actors);
    return changes.length ? world.apply(changes) : world;
  }
  saved(world: World, actors: LivingGroup[]): 'same' {
    if (this.changes(world, actors).length) { throw new Error('Inconsistent saved facts of who is there'); }
    return 'same';
  }
  endowed(): void { /* Nobody has a purse of their own. */ }
  paid(): void { /* Nor pays from one. */ }
  redeclared(): undefined { return undefined; }
  private static made(this: void, _catalog: ItemCatalog, { id, context }: CreatureEntry): Creature {
    return { id, name: context.name ?? id, raceId: 'somebody',
      base: { strength: 0, dexterity: 0, intelligence: 0, wisdom: 0, constitution: 0, charisma: 0, maxHp: 1, maxMana: 0,
        speed: 0, level: 1, abilities: [] },
      state: { hp: 1, mana: 0, gold: 0, experience: 0, learnedAbilities: [], conditions: [] } };
  }
  // A group with none of its own left is dead, unless its people went along with a company (joinedAs).
  private changes(world: World, actors: LivingGroup[]): Change[] {
    const has = new Set(world.module.relations.map(r => r.name)), references = this.bound(world.module);
    const went = new Set(has.has('joinedAs') ? world.related('joinedAs').map(f => f.args[1]) : []);
    return actors.flatMap(({ id, members, player }) => [
      ...members.flatMap(m => [['memberOf', true, references.get(m)!, id], ['awake', true, references.get(m)!]] as const),
      ['company', !!player, id], ['able', members.length > 0, id], ['dead', !members.length && !went.has(id), id],
    ] as (readonly [string, boolean, ...string[]])[]).flatMap(([name, holds, ...args]) => {
      const call = ModuleWriter.call(name, ...args);
      if (!has.has(name) || world.holds(World.key(call)) === holds) { return []; }
      return [{ kind: holds ? 'assert' : 'retract', call }];
    });
  }
  bound(module: Module): Map<string, string> {
    const { entities } = module, kept = PlainLives.bindings.get(module);
    if (kept?.of === entities.length) { return kept.by; }
    const by = new Map(entities.flatMap(e => e.creatureId ? [[e.creatureId, e.id] as const] : []));
    PlainLives.bindings.set(module, { of: entities.length, by });
    return by;
  }
}
