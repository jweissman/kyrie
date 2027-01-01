import { Virtues } from '../../../scripts/balance/virtues';
import type { CreatureStore } from '../../../src/creature-store';
import type { EncounterParticipant } from '../../../src/model';
import { Muster } from '../../../src/muster';

// Those who fight in the dive, made ready as in any fight, and with the virtues that the four bear laid on them before
// it begins, or nothing that a virtue does as a fight opens would be done.
export class DiveMuster extends Muster {
  override readonly quiet = false;
  constructor(store: CreatureStore, who: readonly Pick<EncounterParticipant, 'creatureId' | 'team'>[],
    bears: ReadonlyMap<string, readonly string[]>) {
    super(store.catalog, who.map(w => store.get(w.creatureId)), who, {});
    for (const f of this.fighters) { Virtues.bear(f, bears.get(f.id) ?? []); }
  }
}
