import type { PlaySession } from '../../src/session/play-session';
import { PlayerView } from '../../src/presentation/player-view';
import { KnownWays } from '../../src/presentation/known-ways';
import { Played } from './played';

// A choice a spec names by its words, taken as a player would where the town's ways now follow its quarters
// (OR-8098): where it is not offered here, the way to the quarter's heart it is offered from is taken first
// (KnownWays.quarterWay), then the choice is found there.
export class Quartered {
  static async choice(s: PlaySession, re: RegExp): Promise<ReturnType<typeof PlayerView.choices>[number] | undefined> {
    const all = () => PlayerView.choices(s.campaign);
    if (!all().some(x => re.test(x.choice.name))) {
      const via = KnownWays.quarterWay(s.campaign, re.source, all().map(x => ({ command: x.choice.id })));
      if (via) { await Played.leg(s, via.command); }
    }
    return all().find(x => re.test(x.choice.name));
  }
}
