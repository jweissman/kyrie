import { Delta } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { CampaignEvent } from '../record';

// Who acts for the company while the one who plays lies senseless: the first still standing (OR-12803), by name, in the
// row (Hand) and in what is told of it (Telling). While the one who plays is up, nobody is named.
export class Acting {
  // Of a company, the one who plays first: who acts for them.
  static of(party: readonly { name: string; hp: number }[]): string | undefined {
    return party[0] && party[0].hp <= 0 ? party.find(m => m.hp > 0)?.name.split(', ')[0] : undefined;
  }
  // Who did what this event tells: whoever made its check, else the first still up; none where the one who plays was
  // up as it began.
  static did(campaign: CampaignView, event: CampaignEvent): string | undefined {
    const { partyIds, creatures } = campaign.readout, felled = Delta.facts(campaign.changed(event), 'fallen').length > 0;
    const party = partyIds.flatMap(id => creatures.filter(c => c.id === id)
      .map(c => ({ id, name: c.name, hp: c.state.hp }))), first = felled ? undefined : this.of(party);
    const maker = first && event.combat.find(e => e.type === 'check')?.actor;
    return maker ? party.find(m => m.id === maker)?.name.split(', ')[0] ?? first : first;
  }
}
