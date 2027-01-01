import { Content } from '../content';
import { SpellModes } from '../rules/spell-modes';
import type { ArenaAbility, Module } from 'kyr-lang';
import { DeclaredJoined } from './declared-joined';

type Entity = Module['entities'][number];
// What the world declares that the creatures' projection writes about: which relations it has, and its capabilities,
// items, item kinds, member bindings and abilities.
export interface Declared {
  has: Set<string>; measures: Set<string>; abilityIds: Set<string>; declared: ArenaAbility[]; field: ArenaAbility[];
  hostile: ArenaAbility[];
  capabilities: Entity[]; items: Entity[]; kinds: Entity[]; references: Map<string, string>; itemIds: Set<string>;
  callings: Map<string, string[]>; ancestries: Map<string, string[]>;
}
// Read once for a module while its lists are as long as they were (a frontier adds to them).
export class CreatureDeclared {
  private static readonly declarations = new WeakMap<Module, { lengths: string; declared: Declared }>();
  // Read whole, never carried from a module joined from (see of): the oracle's (test/small/declared-joined).
  static afresh = false;
  static of(module: Module): Declared {
    const before = this.kept(module);
    if (before) { return before; }
    // A module joined from one already read: that one's, with what the join added (OR-127: a placement's every
    // module joined had read the world's ten thousand entities again, three times on a1's way to the tower).
    const made = (!this.declarations.has(module) && !this.afresh && DeclaredJoined.of(module, this.kept.bind(this)))
      || DeclaredJoined.made(module.entities, module.relations, module.measures);
    this.declarations.set(module, { lengths: this.lengths(module), declared: made });
    return made;
  }
  static { DeclaredJoined.abilities = CreatureDeclared.abilitiesAmong.bind(CreatureDeclared); }
  private static abilitiesAmong(ids: ReadonlySet<string>): ArenaAbility[] {
    return SpellModes.field(Content.abilities).filter(a => ids.has(a.id));
  }
  // What was read of a module, while its lists are as long as they were.
  private static kept(module: Module): Declared | undefined {
    const kept = this.declarations.get(module);
    return kept?.lengths === this.lengths(module) ? kept.declared : undefined;
  }
  private static lengths({ entities, relations, measures }: Module): string {
    return `${entities.length}:${relations.length}:${measures.length}`;
  }
}
