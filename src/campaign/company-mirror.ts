import { Battle } from '../battle';
import { Content } from '../content';
import type { DreamOpponent } from '../model';
import { Muster } from '../muster';
import { CreatureStore } from '../creature-store';
import type { Campaign } from './campaign';
import { CompanyCommand } from './company-command';

// Both sides are assembled from copies of the company's records. The doubles also own copies of every item.
export class CompanyMirror {
  private static fresh(id: string, used: Set<string>) {
    while (used.has(id)) { id += '_'; }
    used.add(id); return id;
  }
  // The standing glass in the world: the company against its doubles, in active time from the first.
  static of(campaign: Campaign, seed: string) {
    const { store, sides } = this.sides(campaign);
    const battle = Battle.encounter(store, sides, { seed, rehearsed: true, activeTime: true, maxTurns: 96 });
    battle.you = campaign.partyIds[0];
    return { battle, rights: CompanyCommand.of(campaign) };
  }
  // A foe brought to mind, fought as a fight in the world is (Campaign.encounterBattle; DR-482): its threshold, the
  // choice of active time or rounds, and whose hands are the player's.
  static rehearsed(campaign: Campaign, foe: DreamOpponent, seed: string): Battle {
    const { store, sides } = this.sides(campaign, foe);
    const battle = Battle.encounter(store, sides, { seed, rehearsed: true });
    battle.you = campaign.partyIds[0]; battle.offerTime = true; battle.rights = CompanyCommand.of(campaign);
    return battle;
  }
  // The books' heroes, who are nobody's company: the four of them the player's to command, by rehearsal's terms; or
  // watched, both sides on the clock from the first and none of them anyone's (DR-507).
  static commanded(campaign: Campaign, foe: DreamOpponent, seed: string): Battle {
    const battle = this.rehearsed(campaign, foe, seed);
    battle.rights = new Set(campaign.partyIds);
    return battle;
  }
  static watched(campaign: Campaign, foe: DreamOpponent, seed: string): Battle {
    const { store, sides } = this.sides(campaign, foe);
    return Battle.encounter(store, sides, { seed, rehearsed: true, activeTime: true, maxTurns: 96 });
  }
  private static sides(campaign: Campaign, foe?: DreamOpponent) {
    const ours = campaign.partyIds.map(id => campaign.creatureStore.get(id));
    if (!ours.some(c => c.state.hp > 0)) { throw new Error('No one can take the field.'); }
    const ids = new Set(ours.map(c => c.id));
    const items = new Set(ours.flatMap(c => (c.state.inventory ?? []).map(i => i.id)));
    const remembered = foe?.cast ?? (foe?.body ? [{ ...foe.body, name: foe.called ?? foe.name }] : []);
    const dreamed = new Content('dream:' + (foe?.id ?? 'mirror'));
    const doubles = remembered.length ? remembered.map((f, i) => dreamed.createCreature(campaign.catalog,
      this.fresh('dream_opponent_' + i, ids), { ...f, prepared: true })) : ours.map(c => {
      const other = structuredClone(c); other.id = this.fresh(`double_${c.id}`, ids); other.name = `${c.name}’s double`;
      for (const item of other.state.inventory ?? []) { item.id = this.fresh(`double_${item.id}`, items); }
      return other;
    });
    return { store: new CreatureStore(campaign.catalog, [...ours, ...doubles]), sides: Muster.opposed(ours, doubles) };
  }
}
