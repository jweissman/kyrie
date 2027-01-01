import type { GlancePage } from './glance-page';
import type { Promoted } from './glance-types';
import { HeldActs, type Held } from './held-acts';
import { Homeward } from './homeward';
import { Itineraries } from './itinerary';
import { LedUnchosen, type Drawn } from './led-unchosen';
import type { Candidate } from './promotion';
import { Undertakings } from './undertakings';

// The aim to take up, where what it would have the company do from here is to go: one row, which goes by the way out of
// here that is its step, or the first of its journey, and takes the aim up as it is gone by (DR-510, OR-13284; as an
// act that is its step does, HeldLead.fold, OR-466). "Take up this aim" and "To Grovewatch green" had stood one over
// the other on the first page of a life, two rows and two presses for one intention, and the first of them did nothing
// that could be seen; so had "Resolve to look for your sister" and "Set out for the founder's vault", one after the
// other. The row says both: the aim, by what it bids, and beside it the way ("Set out to look for your sister": To
// Grovewatch green). An aim whose words bid nothing is set out on by the place it leads to, by its name, or else said
// by the way, its words beside it. By the way alone, a life come on a wager ("Twelve coin says you will not go down …")
// began with a row to the green like any other, no aim on the page to take up: 16 of 60 lives set out with at once, and
// every wager's among them (OR-13528).
// Which way that is, is read as the page would be with the aim followed (GlancePage.following), so that it goes where
// the gold would. Where the gold would be anything else, or a way to something wanted first, which is said (the
// smithy, to ask Nell along), the aim stays a decision of its own ("Resolve to clear the crypt"), and the ways it leads
// by stay among the place's (HeldActs.beside).
// Nor is the way home taken up into it, which is a row of its own from the country about the town (Compass.home): the
// gate walked in again by had been "Set out through the broken wall of the founder's vault" (OR-12251).
export class HeldWay {
  static folded(held: Held, page: GlancePage): Held {
    const { pull, acts } = held, aim = page.screen.aims?.find(a => a.id === pull?.aim);
    if (!pull?.choice.startsWith('follow:') || !aim || Undertakings.followed(page.campaign)) { return held; }
    const way = this.way(page, aim.id), bid = HeldActs.said(page.screen, aim);
    if (!way || HeldActs.to(way) === Homeward.about(page.campaign)?.to) { return held; }
    const { choice, label, marks, command, exit } = way, beside = HeldActs.beside(held, pull, page.screen);
    return { ...held, acts: acts.filter(a => a.choice !== choice && !beside.has(a.choice)),
      pull: { ...pull, choice, marks, ...command ? { command } : {}, ...exit ? { exit } : {},
        ...bid ? { label: HeldActs.settingOut(bid), note: label } : HeldActs.settingOn(page.screen, aim, label),
        takes: true } };
  }
  // The way out of here the aim would have gone by, open: the gold itself, or the first leg of the journey it is.
  private static way(page: GlancePage, aim: string): Promoted | Candidate | undefined {
    const { campaign, rows, screen } = page, { acts, continuance } = page.following(aim).leads;
    const gold = continuance?.said ? undefined : acts.find(a => a.aspects.includes('undertaking'));
    const to = gold && !gold.unmet && gold.command?.startsWith('travel:') ? HeldActs.to(gold) : undefined;
    // Or the whole of it, where it is one walk of the page's (Onward).
    const walk = screen.around?.some(d => d.id === to && d.aim && !d.crosses);
    const first = to && !walk && Itineraries.plan(campaign, to)?.legs[0]?.to;
    const way = rows.led.find(c => c.choice === (first ? `exit:${first}` : gold?.choice));
    // Across the country it is the map's to take (MenuModel.found).
    const over = !way || screen.exits.find(e => e.id === way.exit)?.crosses;
    return over || !this.going(way) || gold!.unmet || way.barred || way.held ? undefined : first ? way : gold;
  }
  // A step out of here, or a walk.
  private static going(a: Pick<Promoted, 'command' | 'choice'>): boolean {
    return !!a.command && /^(?:exit|travel):/.test(a.choice);
  }
  // The aim a page has a row to take up, and the way it has for it, kept with the page (LedPages): only the row the
  // player saw takes an aim up, never the same way gone by with no page between (a leg of a journey, a line of a
  // script).
  static offered({ shown }: Drawn, pull: Promoted | undefined): Pick<Drawn, 'offers' | 'way'> {
    const { aim, command } = pull ?? {};
    return !aim ? {} : { ...shown.has(LedUnchosen.key(pull!)) ? { offers: aim } : {},
      ...command && this.going(pull!) ? { way: { command, aim } } : {} };
  }
}
