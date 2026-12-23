import type { Journey } from '../../src/session/journey';
import type { TickHost } from '../../src/campaign/campaign-tick';

// A band brought to a wound's edge before it is fought: for a spec whose subject is what comes of the fight won, so
// that whether it is won is no throw of its one seed's dice (how often it is, the forecasts' specs hold).
export class Wounded {
  static at(campaign: Journey['campaign'], who: string, hp = 1): void {
    const { definition, creatures } = (campaign as unknown as TickHost).tickState;
    const members = definition.actors.find(a => a.id === who)?.members ?? [];
    if (!members.length) { throw new Error(`Nobody is of ${who}`); }
    const lease = creatures.acquire(members);
    try {
      for (const c of lease.creatures) { c.state.hp = Math.min(c.state.hp, hp); }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    campaign.refreshProjection();
  }
}
