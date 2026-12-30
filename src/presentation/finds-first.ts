import type { Continuance } from './aim-answer';
import type { GlancePage } from './glance-page';
import type { Promoted, Why } from './glance-types';
import { Guarded } from './guarded';
import { HeldActs } from './held-acts';
import { Laden } from './laden';
import { LedUnchosen } from './led-unchosen';
import { Promotion, type Candidate } from './promotion';

type Stood = Pick<GlancePage, 'campaign' | 'here' | 's' | 'screen'>;

// What lies here for the taking is had before the company goes on from here (OR-13070): where the page would lead first
// by a way out of the place, a find or loose coin that is nobody's, had by one act at no risk, stands before it, and
// the way next to it. With a gold way on on nearly every page nothing else was led to: s0's warrior went through a
// king's treasury, past his torc, a golden idol, a ring of protection and a mantle of charisma, each the second row,
// and came up as poor and as badly armed as she went down.
// Never while something presses: a danger here or its warning, the dark, an answer owed, somebody of the company down;
// nor once it carries more than it can (Laden.full). And warned off by a band beyond the company, it is led to none at
// all, for each takes a minute of what the band will wait (AimStandoff).
// One left lying is the player's choice: led once and gone on from, it stands second from then on.
// Four have room, and a find not among them yet takes the place of the last: never of the row the page's own line names
// (OR-13421). At a haulage shaft's foot the page said "Your aim's way on is to the haulage way, at a risk", and the
// star-iron before the four had put that very row off it.
export class FindsFirst {
  private static readonly presses: ReadonlySet<Why> = new Set(['helpless', 'dark', 'answer', 'danger', 'warned',
    'retreat']);
  static led(acts: Promoted[], cands: readonly Candidate[], { campaign, here, s, screen }: Stood,
    continuance?: Continuance): Promoted[] {
    if (screen.warned && Guarded.hostile(campaign, here)) { return acts.filter(a => a.why !== 'spoils'); }
    if (!this.goesOn(acts, s) || Laden.full(campaign)) { return acts; }
    const lying = cands.filter(c => this.lies(c) && !LedUnchosen.left(campaign, here, c)
      && !LedUnchosen.stood(campaign, here, c));
    const find = lying.find(c => acts.some(a => a.choice === c.choice)) ?? lying[0];
    if (!find) { return acts; }
    const led = acts.find(a => a.choice === find.choice) ?? Promotion.ledFor(find, 'spoils', [...find.whys]);
    const rest = acts.filter(a => a !== led);
    const last = rest.length < Promotion.all ? undefined : rest.findLast(a => !HeldActs.named(a, continuance));
    return [led, ...rest.filter(a => a !== last)].slice(0, Promotion.all);
  }
  // Whether the page leads first by a way out of the place, and nothing presses.
  static goesOn(acts: readonly Promoted[], s: Stood['s']): boolean {
    return !!acts[0] && this.leaves(acts[0]) && !s.down && !s.dark && !acts.some(a => this.presses.has(a.why));
  }
  static leaves(a: Promoted): boolean { return !!(a.exit ?? a.command?.startsWith('travel:')); }
  // Had by one act at no risk: never a buyer's offer, nor the way to one, nor what would rouse whoever is here.
  static lies(c: Candidate): boolean {
    return !c.barred && !c.held && !c.spent && !c.passed && !c.sale && !['way', 'travel'].includes(c.kind)
      && !c.marks.length && c.whys.includes('spoils');
  }
}
