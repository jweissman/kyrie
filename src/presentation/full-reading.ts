import type { Campaign } from '../campaign/campaign';
import { type Operator, ModuleWriter } from 'kyr-lang';
import type { PublicChoice } from './action-presentation';
import { PlayerView } from './player-view';
import { PlayerRevision } from './player-revision';

// Someone who would join a company that has no room: the one who plays and three companions (the owner's ruling,
// 5 December). Read as RefusalReading reads a refused service: the same commands grounded once in a world where the
// company has room, keeping those that open there and not here, so the offer is drawn and says why, never taken and
// never dropping anyone already in the company.
export interface Crowded { choice: PublicChoice; action: Operator }
export class FullReading {
  static read(campaign: Campaign): Crowded[] {
    return PlayerRevision.of(campaign).reading('company full', () => this.crowded(campaign));
  }
  private static crowded(campaign: Campaign): Crowded[] {
    const world = campaign.world, actor = campaign.playerActor;
    const full = actor && ModuleWriter.call('companyFull', actor);
    if (!actor || !full || !world.module.relations.some(r => r.name === 'companyFull') || !world.test(full)) { return []; }
    const joining = new Set(campaign.module.actions.filter(a => a.resolve?.name === 'enlist').map(a => a.id));
    const roomy = world.apply([{ kind: 'retract', call: full }]);
    const legal = new Set(campaign.offered().map(a => a.id));
    const opened = campaign.operators.applicable(roomy, actor, joining).filter(op => !legal.has(op.id));
    return PlayerView.offer(campaign, opened);
  }
  static readonly why = 'The company is full: you and three companions. Someone must stay behind first.';
}
