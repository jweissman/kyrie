import { Battle } from '../battle';
import { CreatureStore } from '../creature-store';
import type { Campaign } from './campaign';
import { CompanyCommand } from './company-command';

// Both sides are assembled from copies of the company's records. The doubles also own copies of every item.
export class CompanyMirror {
  private static fresh(id: string, used: Set<string>) {
    while (used.has(id)) { id += '_'; }
    used.add(id); return id;
  }
  static of(campaign: Campaign) {
    const ours = campaign.partyIds.map(id => campaign.creatureStore.get(id));
    if (!ours.some(c => c.state.hp > 0)) { throw new Error('No one can take the field.'); }
    const ids = new Set(ours.map(c => c.id));
    const items = new Set(ours.flatMap(c => (c.state.inventory ?? []).map(i => i.id)));
    const doubles = ours.map(c => {
      const other = structuredClone(c); other.id = this.fresh(`double_${c.id}`, ids); other.name = `${c.name}’s double`;
      for (const item of other.state.inventory ?? []) { item.id = this.fresh(`double_${item.id}`, items); }
      return other;
    });
    const store = new CreatureStore(campaign.catalog, [...ours, ...doubles]);
    const battle = Battle.encounter(store, [...ours.map(c => ({ creatureId: c.id, team: 'fighters' as const })),
      ...doubles.map(c => ({ creatureId: c.id, team: 'goblins' as const }))],
    { seed: 'company-rehearsal', rehearsed: true, activeTime: true, maxTurns: 96 });
    battle.you = campaign.partyIds[0];
    return { battle, rights: CompanyCommand.of(campaign) };
  }
}
