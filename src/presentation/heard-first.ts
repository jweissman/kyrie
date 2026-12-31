import { FindsFirst } from './finds-first';
import type { GlancePage } from './glance-page';
import type { Promoted } from './glance-types';
import { LedUnchosen } from './led-unchosen';

type Stood = Pick<GlancePage, 'campaign' | 'here' | 's' | 'screen'>;

// Whoever is here with something of the company's to do with them is turned to before it goes on from here, as what
// lies here is taken up (FindsFirst): where the page would lead first by a way out of the place, a row of it that is
// done here, for an aim the company holds and does not follow, or that answers what one of the company has asked
// (a favour), stands before it, and the way is next (OR-13850). With a gold way on on nearly every page, a story met
// on the road of another was the second row and never led to: two led lives of two were taken past a boy dying in the
// vault, whom the same page told of, to the stair behind him.
// Only before the gold: with no aim followed the page asks which is to be gone on with, and another's is no nearer
// (Homecoming).
// Only a row the page has already, so that none gives its place; never over what presses (a danger, the dark, an answer
// owed, somebody down). One left is the player's choice: led once and gone on from, it stands second from then on.
export class HeardFirst {
  static led(acts: Promoted[], { campaign, here, s, screen }: Stood): Promoted[] {
    if (screen.warned || !acts[0]?.continues || !FindsFirst.goesOn(acts, s)) { return acts; }
    const theirs = acts.find(a => this.waits(a) && !LedUnchosen.left(campaign, here, a)
      && !LedUnchosen.stood(campaign, here, a));
    return theirs ? [theirs, ...acts.filter(a => a !== theirs)] : acts;
  }
  // Done where the company stands: no way, and no row that only takes an aim up.
  private static waits(a: Promoted): boolean {
    return (a.why === 'held' || a.why === 'favour') && !FindsFirst.leaves(a) && !a.choice.startsWith('follow:');
  }
}
