import type { Campaign } from '../../src/campaign/campaign';
import { Advancement } from '../../src/rules/advancement';
import { LevelDrain } from '../../src/rules/level-drain';
import type { Creature } from '../../src/creature';
import type { CreatureStore } from '../../src/creature-store';

// The second level's experience, had by one of the company without the fights it comes of; the level itself is taken at
// the next night under a roof.
export class LevelEarned {
  // who: which of them, the one who plays first.
  static by(c: Campaign, who = 0): void {
    this.changed(c, who, creature => { creature.state.experience = Advancement.threshold(2); });
  }
  // A level taken from one of them by the dead (LevelDrain): the level they hold still.
  static drained(c: Campaign, who: number): number {
    return this.changed(c, who, creature => {
      creature.state.conditions.push({ id: LevelDrain.id, remaining: 1, clock: 'until-removed' });
    });
  }
  private static changed(c: Campaign, who: number, by: (creature: Creature) => void): number {
    const lease = (c as unknown as { creatures: CreatureStore }).creatures.acquire([c.readout.partyIds[who]!]);
    try {
      by(lease.creatures[0]!);
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    c.refreshProjection();
    return lease.creatures[0]!.base.level;
  }
}
