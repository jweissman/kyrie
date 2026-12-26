import type { Campaign } from './campaign';

// An ally who explicitly offered to fight at the player's word, recognised by the body that actually joined them.
export class CompanyCommand {
  static of(campaign: Campaign): Set<string> {
    const first = campaign.partyIds[0], company = campaign.playerActor;
    const ids = new Set(first ? [first] : []);
    if (company && campaign.world.relates('fightsAtYourWord') && campaign.world.relates('joinedAs')) {
      const members = new Set(campaign.world.relatedTo('fightsAtYourWord', company)
        .flatMap(f => campaign.world.relatedTo('joinedAs', f.args[0]!).map(m => m.args[0])));
      for (const e of campaign.module.entities) {
        if (members.has(e.id) && e.creatureId && campaign.partyIds.includes(e.creatureId)) { ids.add(e.creatureId); }
      }
    }
    return ids;
  }
}
