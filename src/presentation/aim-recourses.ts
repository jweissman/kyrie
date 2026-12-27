import { type Recourse, Recourses } from '../process';
import { Acquaintance } from './acquaintance';
import { Outmatched } from './outmatched';
import { PlayerRevision } from './player-revision';
import type { Candidate } from './promotion';
import { PlayerFrame } from './player-frame';
import { Undertakings } from './undertakings';

type Campaign = PlayerRevision['campaign'];
// What stands in the way of the aim followed, from where the company stands, as the runtime has it (Recourses,
// OR-8751): each record read once for a revision of the player's, and by everyone from here.
export class AimRecourses {
  // Whoever holds the place against the aim's way on, and the act that meets them.
  static demand(campaign: Campaign, here: string): Recourse | undefined {
    const aim = Undertakings.followed(campaign), now = PlayerRevision.of(campaign);
    return aim && now.reading(`demand|${aim.id}|${here}`,
      () => Recourses.demand(campaign, aim, new Acquaintance(now, here)));
  }
  // All that stands, for the reasons and for whoever is sent the frame.
  static all(campaign: Campaign, here: string): readonly Recourse[] {
    return [Outmatched.recourse(campaign, here), this.demand(campaign, here)].filter(r => !!r);
  }
  // The row of the page that does a record's act.
  static row(campaign: Campaign, cands: readonly Candidate[], act: string | undefined): Candidate | undefined {
    const frame = PlayerFrame.of(campaign);
    return act ? cands.find(c => !c.barred && !c.held && frame.row(c.command ?? c.choice)?.action.id === act)
      : undefined;
  }
}
