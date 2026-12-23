import type { PlaySession } from '../../src/session/play-session';
import { EmptyBelow } from '../../src/presentation/empty-below';
import { PlayerRevision } from '../../src/presentation/player-revision';
import { Comings } from '../../src/process';
import type { Stager } from './staging';

// A night slept in the town where the page says no one is left below that the company can take on, and that others move
// in by first light (OR-10570, EmptyBelow): the careful lives of s9 and s10 had gone down three times more the same day
// to nothing. A player who reads it takes the bed the page leads, at the shrine, whose pallet is a coin.
export class QuantityWaits {
  static readonly shrine = 'region__s1_shrine';
  // Off: the same lives with the words unread (what those who come by day are worth alone).
  static heeds = true;
  static async sleep(s: PlaySession, d: Stager): Promise<void> {
    if (!this.heeds || !EmptyBelow.of(PlayerRevision.of(s.campaign))) { return; }
    await d.walk(s, this.shrine);
    // A bed taken in the morning is eight hours, and up again before dark: the day is waited out first, as the page
    // leads it.
    if (!Comings.slept(s.campaign)) { await d.act(s, d.ids(s).find(id => id.startsWith('wait_for_dark'))); }
    for (const v of ['take_lodging_guest(', 'take_lodging(']) {
      const bed = d.ids(s).find(id => id.startsWith(v));
      if (bed && await d.act(s, bed)) { return; }
    }
  }
}
