import { Battle } from '../../../src/battle';
import type { Creature } from '../../../src/creature';
import { CreatureStore } from '../../../src/creature-store';
import { ItemCatalog } from '../../../src/item-catalog';
import type { Command } from '../../../src/model';
import { DiveMuster } from './dive-muster';

// Who fights in a room, what the four bear, and the seed of its dice.
interface Sides { ours: readonly Creature[]; theirs: readonly Creature[];
  bears: ReadonlyMap<string, readonly string[]>; seed: string }
// A fight of the dive, which writes what came of it back to those who were in it; and the same fight as it now stands,
// as often as it is asked for, to be tried in: of those who fight, made ready once, and nothing of that is kept.
export class DiveFight {
  readonly battle: Battle;
  private readonly store: CreatureStore;
  private readonly who: { creatureId: string; team: 'fighters' | 'goblins' }[];
  private readonly line: Command[] = [];
  private tried?: { store: CreatureStore; muster: DiveMuster };
  constructor(private readonly sides: Sides) {
    this.who = [...sides.ours.map(({ id }) => ({ creatureId: id, team: 'fighters' as const })),
      ...sides.theirs.map(({ id }) => ({ creatureId: id, team: 'goblins' as const }))];
    const { store, muster } = this.ready();
    this.store = store;
    this.battle = Battle.encounter(store, this.who, { seed: sides.seed, maxTurns: 300, muster });
  }
  private ready(): { store: CreatureStore; muster: DiveMuster } {
    const { sides: { ours, theirs, bears }, who } = this;
    const store = new CreatureStore(ItemCatalog.canon, structuredClone([...ours, ...theirs]));
    return { store, muster: new DiveMuster(store, who, bears) };
  }
  step(command: Command): ReturnType<Battle['step']> {
    this.line.push(command);
    return this.battle.step(command);
  }
  // Whoever has tried in it closes it, before it is asked for again.
  again(): Battle {
    const { store, muster } = this.tried ??= this.ready();
    const battle = Battle.encounter(store, this.who, { seed: this.sides.seed, maxTurns: 300, muster, rehearsed: true });
    for (const command of this.line) { battle.step(command); }
    return battle;
  }
  // One who was in it, as it left them.
  left(id: string): Creature { return this.store.get(id); }
}
