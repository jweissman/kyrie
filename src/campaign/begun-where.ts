import { ModuleWriter } from 'kyr-lang';
import type { Campaign } from './campaign';

// Where a life begins in an authored world, by its standing (CampaignManifest.begins; OR-14422): the highborn in the
// city and anybody else in the village, of one world. Whoever's standing is not named there begins where the company's
// own module has it. A place is named as an import names it ("pentrice.salt_quay").
export class BegunWhere {
  static by(campaign: Campaign, begins: Readonly<Record<string, string>> | undefined,
    standing = ''): void {
    const named = begins?.[standing], you = campaign.playerActor;
    if (!named || !you) { return; }
    const place = named.replace('.', '__'), here = campaign.world.one('at', you);
    if (!campaign.module.entities.some(e => e.id === place)) { throw new Error(`No place ${named} for a life to begin in`); }
    // Their beginning is there and nowhere else: where they have been is read on from it (Beginnings), so that they
    // have not been where the company's own module had them.
    const { world } = campaign, { module } = world;
    const initial = module.initial.map(c => c.kind === 'assert' && c.call.name === 'at' && c.call.args[0] === you
      ? { ...c, call: ModuleWriter.call('at', you, place) } : c);
    campaign.commitWorld(world.withModule({ ...module, initial }).apply([
      ...here ? ['at', 'been'].map(fact => ({ kind: 'retract' as const, call: ModuleWriter.call(fact, you, here) })) : [],
      { kind: 'assert', call: ModuleWriter.call('at', you, place) }]));
  }
}
