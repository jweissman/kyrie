import type { Campaign, CampaignEvent } from '../campaign/campaign';
import { PlayerView } from '../presentation/player-view';
import { PlayerFrame } from '../presentation/player-frame';
import type { Receipt } from './open-command';

// A command as a client gives it (OR-8696, with OR-8695): its key, the row's id the page and the kept transcript know
// it by, and, where the client has it, the grounded act itself (every row carries it: row.action.id), done as it is.
export interface Given { key: string; act?: string }
// A command done: what it meant (the event), its receipt, and the projection after it, read when a client asks for it
// and never before (one projection per command: OR-8695's carrier).
export interface Commanded { result: CampaignEvent; receipt: Receipt | undefined; projection: () => PlayerFrame }

// Which act a command is, read against the legal actions (Campaign.offered) and not the presented frame: 97.7% of the
// rows' ids are an abbreviation of their act (maturity-status-2026-12-18.md, "A command's identity, read"), which only
// the frame turns back into it. Given the act, or a command that is an offered act's own id, nothing of the frame is
// built; a row's id (an older client's, a kept transcript's) is found through the frame as before (PlayerView.resolve,
// with ChoiceIds' positional fallback, which only the old transcripts still need).
export class CommandCoordinator {
  static act(campaign: Campaign, command: string, act?: string): string {
    const offered = campaign.offered();
    if (act !== undefined && offered.some(a => a.id === act)) { return act; }
    if (offered.some(a => a.id === command)) { return command; }
    return PlayerView.resolve(campaign, command);
  }
  // The act a client's row for the command carries, as a client that holds the frame sends it (the page's host).
  static given(campaign: Campaign, command: string): { act: string } | undefined {
    const act = PlayerFrame.of(campaign).row(command)?.action.id;
    return act === undefined ? undefined : { act };
  }
  static done(campaign: Campaign, result: CampaignEvent, receipt: Receipt | undefined): Commanded {
    return { result, receipt, projection: PlayerFrame.of.bind(PlayerFrame, campaign) };
  }
}
