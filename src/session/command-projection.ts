import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../campaign/campaign';
import { PlayerFrame } from '../presentation/player-frame';
import { CommandTelling, type Before } from './command-telling';

// The frame after a command (Commanded.projection), and its telling (Commanded.telling), each worked out the first
// time a client asks for it and the same for every client after (OR-8695: one projection per command). Sealed (the
// default): worked out before the session's next command where no one has asked yet, so that asked later it is still
// this command's (OR-9504). Unsealed (Given.unsealed): read only while the session stands where the command left it
// (still), and refused after, never worked out of a later command's world (as a journey's owed page: StepPage).
export class CommandProjection {
  private frame?: PlayerFrame;
  private telling?: CommandTelling;
  constructor(private readonly campaign: CampaignView, private readonly event: CampaignEvent,
    private readonly before?: Before, private readonly still?: () => boolean) {}
  of(): PlayerFrame {
    if (!this.frame) { this.kept('frame'); this.frame = PlayerFrame.of(this.campaign); }
    return this.frame;
  }
  told(): CommandTelling {
    if (!this.before) {
      throw new Error('A quiet command has no telling: nothing was perceived before it (Given.quiet)');
    }
    if (!this.telling) { this.kept('telling'); this.telling = CommandTelling.of(this.campaign, this.event, this.before); }
    return this.telling;
  }
  seal(): void { this.of(); if (this.before) { this.told(); } }
  private kept(what: string): void {
    if (this.still && !this.still()) {
      throw new Error(`The ${what} of [${this.event.action}] was not kept: an unsealed command's is read only before `
        + 'the session\'s next command (Given.unsealed)');
    }
  }
}
