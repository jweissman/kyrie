import type { Campaign } from '../../src/campaign/campaign';
import { Advancement } from '../../src/rules/advancement';
import type { CreatureStore } from '../../src/creature-store';

// The second level's experience, had by one of the company without the fights it comes of; the level itself is taken at
// the next night under a roof.
export class LevelEarned {
  // who: which of them, the one who plays first.
  static by(c: Campaign, who = 0): void {
    const lease = (c as unknown as { creatures: CreatureStore }).creatures.acquire([c.readout.partyIds[who]!]);
    try {
      lease.creatures[0]!.state.experience = Advancement.threshold(2);
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    c.refreshProjection();
  }
}
