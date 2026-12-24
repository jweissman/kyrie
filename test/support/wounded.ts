import type { Journey } from '../../src/session/journey';
import type { TickHost } from '../../src/campaign/campaign-tick';

// Hit points set by a spec, written through the store, a lease committed (a record lent lies frozen: OR-10220).
export class Wounded {
  // A band brought to a wound's edge before it is fought: for a spec whose subject is what comes of the fight won, so
  // that whether it is won is no throw of its one seed's dice (how often it is, the forecasts' specs hold).
  static at(campaign: Journey['campaign'], who: string, hp = 1): void {
    this.set(campaign, this.members(campaign, who), c => Math.min(c.state.hp, hp));
  }
  // Or a band as whole as it was made, whatever a fight already had of it.
  static whole(campaign: Journey['campaign'], who: string): void {
    this.set(campaign, this.members(campaign, who), c => c.base.maxHp);
  }
  private static members(campaign: Journey['campaign'], who: string): string[] {
    const { actors } = (campaign as unknown as TickHost).tickState.definition;
    const members = actors.find(a => a.id === who)?.members ?? [];
    if (!members.length) { throw new Error(`Nobody is of ${who}`); }
    return [...members];
  }
  // The company's, each as given.
  static company(campaign: Journey['campaign'], hp: (c: { name: string; state: { hp: number } }) => number): void {
    this.set(campaign, [...campaign.readout.partyIds], hp);
  }
  private static set(campaign: Journey['campaign'], ids: string[],
    hp: (c: { name: string; state: { hp: number }; base: { maxHp: number } }) => number) {
    const lease = (campaign as unknown as TickHost).tickState.creatures.acquire(ids);
    try {
      for (const c of lease.creatures) { c.state.hp = hp(c); }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    campaign.refreshProjection();
  }
}
