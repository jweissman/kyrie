import type { CampaignView } from '../campaign-view';
import type { Operator } from 'kyr-lang';
import { Membership } from '../campaign/membership';
import type { PublicChoice } from './action-presentation';
import { PlayerView } from './player-view';
import { PlayerRevision } from './player-revision';

// Someone who would join a company that has no room: the one who plays and three companions (the owner's ruling,
// 5 December). Read as RefusalReading reads a refused service: the same commands grounded once in a world where the
// company has room, keeping those that open there and not here, so the offer is drawn and says why, never taken and
// never dropping anyone already in the company.
export interface Crowded { choice: PublicChoice; action: Operator }
export class FullReading {
  static read(campaign: CampaignView): Crowded[] {
    return PlayerRevision.of(campaign).reading('company full', () => this.crowded(campaign));
  }
  static full(campaign: CampaignView): boolean { return campaign.partyIds.length >= Membership.most; }
  private static crowded(campaign: CampaignView): Crowded[] {
    return PlayerView.offer(campaign, Membership.crowded(campaign));
  }
  static readonly why = 'The company is full: you and three companions. Someone must stay behind first.';
  // Why this one cannot be taken: the company full, or with room for fewer than would join it (OR-8095).
  static said(campaign: CampaignView): string {
    const room = Math.max(0, Membership.most - campaign.readout.partyIds.length);
    return room === 0 ? this.why : `The company has room for ${room === 1 ? 'one more' : `${room} more`}: you and three`
      + ' companions at most. Someone must stay behind first.';
  }
}
