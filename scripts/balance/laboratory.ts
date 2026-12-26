import type { ArenaAbility } from 'kyr-lang';
import type { ConditionDomain } from '../../src/ports/conditions';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import type { Condition } from '../../src/rules/catalog-schema';

// The game's own installation with a laboratory's conditions and abilities beside its own, for whatever is run within
// it (Installed.within) and nothing else: they are in no catalog, and no play can meet them (DR-234, DR-438).
export class Laboratory implements ConditionDomain {
  private constructor(private readonly told: ConditionDomain, private readonly own: Record<string, Condition>,
    private readonly table: Record<string, Condition>, private readonly acts: ArenaAbility[]) {}
  condition(id: string): Condition | undefined { return this.own[id] ?? this.told.condition(id); }
  exact(id: string): Condition | undefined { return this.own[id] ?? this.told.exact(id); }
  resolve(id: string): string { return this.own[id] ? id : this.told.resolve?.(id) ?? id; }
  statuses(): Record<string, Condition> { return this.table; }
  abilities(): ArenaAbility[] { return this.acts; }
  static with(id: string, conditions: Record<string, Condition>, acts: ArenaAbility[] = []): InstalledDomain {
    const base = Installed.current(), creatures = base.creatures!;
    const own = new Laboratory(base.conditions!, conditions, { ...creatures.statuses(), ...conditions },
      [...creatures.abilities(), ...acts]);
    return { ...base, id, conditions: own,
      creatures: { ...creatures, statuses: own.statuses.bind(own), abilities: own.abilities.bind(own) } };
  }
}
