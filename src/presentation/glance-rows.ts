import { Affordances } from './affordances';
import { AimAnswer } from './aim-answer';
import { AimAside } from './aim-aside';
import { Charge } from './charge';
import { DoableJourneys } from './doable-journeys';
import type { GlancePage, GlancePass } from './glance-page';
import { LedAgain } from './led-again';
import { LedUnchosen } from './led-unchosen';
import { Promotion, type Candidate } from './promotion';
import { Spent } from './spent';
import { Stranded } from './stranded';

// The page's rows as the passes leave them: every row there is, each marked with what holds it back (cands); those the
// page may lead by (led); of them, the ones within the hex, the map carried or not (near: DoableJourneys.within,
// OR-9840), and of those the ones neither passed over nor only heard of (leadable: LedUnchosen.leadable).
export interface Rows { cands: Candidate[]; led: Candidate[]; near: Candidate[]; leadable: Candidate[] }
type RowPass = GlancePass<Candidate[]>;

// What may be led with here, and what is held back from it, in the order it is asked (DR-429). A pass marks or drops
// rows and knows nothing of the others; a new consideration is a name here, with why it stands where it does.
export class GlanceRows {
  // What holds a row back. What no client draws, and what the company could not come back from, are out before what
  // was led is looked at, and what is spent is marked last, of the rows that are left.
  static readonly held: readonly RowPass[] = this.passes('drawn', 'stranded', 'again', 'unchosen', 'spent');
  // What the page is about just now, of those.
  static readonly about: readonly RowPass[] = this.passes('aside', 'charged');
  static of(page: GlancePage): Rows {
    const { campaign, screen } = page;
    const cands = page.through(this.held, Affordances.of(page.scene, screen, page.reading));
    const led = page.through(this.about, cands), near = DoableJourneys.within(screen, led);
    // What is held is no step of the aim's either: never gilded back in (OR-417). What is passed over (LedUnchosen) is
    // not led, but is still the aim's way where it is one.
    return { cands, led, near, leadable: LedUnchosen.leadable(campaign, screen, near) };
  }
  // Never a row no client draws: a way across the hex with no map carried (DoableJourneys.undrawn, OR-7280).
  static drawn(rows: Candidate[], { screen }: GlancePage): Candidate[] { return DoableJourneys.drawn(screen, rows); }
  // Nor a drop into ground the company could not leave as it stands, unless the aim asks for it (Stranded, OR-8094).
  static stranded(rows: Candidate[], { campaign, screen }: GlancePage): Candidate[] {
    return Stranded.hold(campaign, screen, rows);
  }
  // What was done here with nothing happened since is held: never led again (OR-417, see LedAgain).
  static again(rows: Candidate[], { campaign, here }: GlancePage): Candidate[] {
    return LedAgain.hold(campaign, here, rows);
  }
  // What was led turn after turn and passed over gives its place (OR-5440, see LedUnchosen), never leaving the four
  // with nothing (the stair's foot gone back down to).
  static unchosen(rows: Candidate[], page: GlancePage): Candidate[] {
    const { campaign, here, s } = page;
    return LedUnchosen.hold(campaign, rows, { here, aimed: s.aimed },
      c => Promotion.pick(GlanceRows.charged(LedUnchosen.led4(c), page), s)[0]?.choice);
  }
  // What was done here with nothing new to give is spent: drawn grey, never in the four (Spent, OR-6700).
  static spent(rows: Candidate[], { campaign, screen, reading, s }: GlancePage): Candidate[] {
    return Spent.mark(campaign, screen, { idle: reading.idle, aimed: !!s.aimed }, rows);
  }
  // What stands beside the aim takes from a row what it is led for (AimAside.strip); not while an act here moves it on
  // at no danger, which then comes first (AimNeeds.aside).
  static aside(rows: Candidate[], { aside, screen }: GlancePage): Candidate[] {
    return aside && !AimAnswer.atHand(rows) ? rows.map(c => AimAside.strip(c, screen, aside.room)) : rows;
  }
  // At the opening the four are the charge's (see Charge); the place's lenses and ways hold the rest as ever.
  static charged(rows: Candidate[], { campaign, screen, arrival }: GlancePage): Candidate[] {
    return Charge.acts(rows, { campaign, screen, arrival });
  }
  private static passes(...names: ('drawn' | 'stranded' | 'again' | 'unchosen' | 'spent' | 'aside' | 'charged')[]):
    RowPass[] {
    return names.map(name => ({ name, of: this[name].bind(this) }));
  }
}
