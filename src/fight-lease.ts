import { CombatProjection } from './combat-projection';
import type { Creature } from './creature';
import { CreatureStore, type CreatureLease } from './creature-store';
import { Effects } from './effects';
import { ItemCatalog } from './item-catalog';
import type { Fighter } from './model';
import { Muster } from './muster';

// Whom a fight has the use of while it lasts, and how it leaves them.
export class FightLease {
  // An arena's own, of the catalog's kinds alone; a campaign's are leased from its store.
  static arena(fighters: readonly Fighter[]): CreatureLease {
    return new CreatureStore(ItemCatalog.canon, fighters.map(f => this.left(CombatProjection.creature(f))))
      .acquire(fighters.map(f => f.id));
  }
  // Each as the fight stands, written back.
  static commit(lease: CreatureLease, fighters: readonly Fighter[]) {
    lease.commit(lease.creatures.map(was =>
      this.left(CombatProjection.creature(fighters.find(f => f.id === was.id)!, was))));
  }
  // What the fight holds itself is never written back onto a creature (Muster.held).
  private static left(creature: Creature): Creature {
    creature.state.conditions = creature.state.conditions.filter(c => Effects.lasting(c) && c.source !== Muster.held);
    return creature;
  }
}
