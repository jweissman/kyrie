import type { CampaignEvent } from '../record';
import type { CampaignView } from '../campaign-view';
import type { GlancePage } from './glance-page';
import type { Promoted } from './glance-types';
import { HeldActs, type Held } from './held-acts';
import { Undertakings } from './undertakings';

// The aim to take up, where what it would have the company do from here is to go by one of the ways the page has: one
// row, the way itself, which takes the aim up as it is gone by (DR-510, OR-13284; as an act that is its step does,
// HeldLead.fold, OR-466). "Take up this aim" and "To Grovewatch green" had stood one over the other on the first page
// of a life, two rows and two presses for one intention, and the first of them did nothing that could be seen.
// Which way that is, is read as the page would be with the aim followed (GlancePage.following), so that it is the very
// row the gold would rest on. Where the gold would be anything else (somebody to be asked along first), the aim stays
// a decision of its own, and the ways it leads by stay among the place's (HeldActs.beside). So does an aim whose words
// say what to do ("Resolve to ask Owain how many head came down"), or name whom or what it is about: a way's row has no
// place for them, and "To the smithy" would take it up unsaid.
export class HeldWay {
  // The way the page last shown has for the aim, and where in the log it was shown: only the row the player saw takes
  // an aim up, never the same way gone by with no page between (a leg of a journey, a line of a script).
  private static readonly shown = new WeakMap<readonly CampaignEvent[], { at: number; command: string; aim: string }>();
  static folded(held: Held, page: GlancePage): Held {
    const { pull, acts } = held;
    if (!pull?.aim || pull.label !== HeldActs.taking || Undertakings.followed(page.campaign)) { return held; }
    const gold = page.following(pull.aim).leads.acts.find(a => a.aspects.includes('undertaking'));
    const way = gold && !gold.unmet && this.going(gold) ? page.rows.led.find(c => c.choice === gold.choice) : undefined;
    if (!gold || !way || way.barred || way.held) { return held; }
    return { ...held, acts: acts.filter(a => a.choice !== gold.choice), pull: { ...pull, choice: gold.choice,
      ...gold.command ? { command: gold.command } : {}, ...gold.exit ? { exit: gold.exit } : {}, label: gold.label,
      marks: gold.marks } };
  }
  // A step out of here: of a journey only its legs are done, and none of them is the row.
  private static going(a: Promoted): boolean { return !!a.command && a.choice.startsWith('exit:'); }
  // What a page shown leads with, kept beside it (LedPages).
  static led(campaign: CampaignView, pull: Promoted | undefined): void {
    const log = campaign.history, { aim, command } = pull ?? {};
    if (aim && command && this.going(pull!)) { this.shown.set(log, { at: log.length, command, aim }); }
    else { this.shown.delete(log); }
  }
  // The aim a command takes up, where it is the way the page shown has for one still held, and none is followed.
  static taken(campaign: CampaignView, command: string): string | undefined {
    const log = campaign.history, way = this.shown.get(log);
    if (way?.command !== command || way.at !== log.length) { return undefined; }
    const held = Undertakings.held(campaign);
    return !Undertakings.followed(campaign, held) && held.some(o => o.id === way.aim) ? way.aim : undefined;
  }
}
