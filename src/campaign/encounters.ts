import type { EncounterParticipant, Moment, Terms } from '../model';
import { Beside } from './beside';
import { Engagement } from './engagement';
import { Environment } from './environment';
import type { TickHost } from './campaign-tick';
import type { Campaign } from './campaign';

// The fight an act begins: who stands on each side, where it is fought (its light, ground, laws and terms) and the
// moment it opens on, and the seed its dice are drawn from. Campaign.encounterBattle fights it from the campaign's own
// store; a forecast's calibration fights it again on other seeds from a copy of its fighters (OR-10211), so that what a
// forecast is held to is the very fight the act would begin, never a model of it.
export interface Encounter {
  seed: string; group: string; participants: Pick<EncounterParticipant, 'creatureId' | 'team'>[];
  options: { environment?: string; laws: string[]; weary?: string[]; ready?: string[]; dark?: string[];
    terms?: Terms; ground?: string; moment?: Moment };
}
export interface EncounterAsked { group: string; members: readonly string[]; seed: string; assault: boolean }
export class Encounters {
  static of(campaign: Pick<Campaign, 'world' | 'readout' | 'playerActor'> & TickHost, asked: EncounterAsked):
    Encounter {
    const { group, members, seed, assault } = asked, world = campaign.world;
    const foes = Beside.foes(world, campaign.readout, group);
    return { seed, group, participants: [...members.map(creatureId => ({ creatureId, team: 'fighters' as const })),
      ...foes.map(creatureId => ({ creatureId, team: 'goblins' as const }))],
    options: { ...Environment.encounter(world, campaign.playerActor, [...members], group),
      ...assault ? { moment: Engagement.moment(campaign, group) } : {} } };
  }
}
