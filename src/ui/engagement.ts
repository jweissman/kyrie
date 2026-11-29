import type { Campaign } from '../campaign/campaign';
import type { CardTable } from './screen-types';
import { ModuleWriter } from '../lang/index';

// What the company has entered into that is not a threat (OR-173; the owner, 21 November: focus, activity and
// engagement told apart): a hand of cards, a riddle put, a performance, each with its participants, its moves, its
// stakes and its ending. The author asserts engaged_in(company, it) as it begins and retracts it as it ends
// (data/rules/inhabitants.kyr); while it stands Engaged narrows the frame to it as it does to a threat. A card table
// (the arcana's cardTable) says the hand as it stands besides, for a client to draw it (the Spectrum's table).
export class Engagement {
  static of(campaign: Campaign): { engaged?: { id: string; also?: string[]; table?: CardTable } } {
    const world = campaign.world, company = campaign.playerActor;
    if (!company || !world.relates('engaged_in') || !campaign.running) { return {}; }
    const [id, ...also] = world.related('engaged_in').map(r => r.args).filter(([g]) => g === company).map(([, e]) => e!);
    if (!id) { return {}; }
    const table = Engagement.table(campaign, company, id);
    return { engaged: { id, ...also.length ? { also } : {}, ...table ? { table } : {} } };
  }
  // The hand at a card table, read from the world as the arcana's rules keep it (data/rules/arcana.kyr).
  private static table(campaign: Campaign, company: string, id: string): CardTable | undefined {
    const world = campaign.world;
    if (!world.relates('cardTable') || !world.test(ModuleWriter.call('cardTable', id))) { return undefined; }
    const kinds = world.related('arcanum').map(r => r.args[0]!);
    const carried = kinds.filter(k => world.test(ModuleWriter.call('holding', company, k)));
    const yours = carried.find(k => world.test(ModuleWriter.call('leads', company, k)));
    const theirs = world.related('dealerLeads').find(r => r.args[0] === id)?.args[1]?.replace(/^.*__/, '');
    return { mine: world.number(ModuleWriter.call('tricksMine', id)), hers: world.number(ModuleWriter.call('tricksHers', id)),
      ...theirs ? { theirs: theirs.replace(/^face_/, '') } : {}, ...yours ? { yours } : {}, carried };
  }
}
