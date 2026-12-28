import { EntityIndex } from 'kyr-lang';
import type { AimCase } from './aim-case';
import { AimSaid } from './aim-said';
import type { Promoted } from './glance-types';
import { LedAgain } from './led-again';
import { SiteOutsides } from './site-outsides';

type Campaign = AimCase['campaign'];
// What the page says of the company and of the way on: how each of them stands (state), what bars it here (bars), and
// why the gold stops or turns back (gold).
export interface Wants { state: string[]; bars: string[]; gold: string[] }
// Which of it the company has been told already. "What is left of the old cisterns lies past more than the company can
// take as it stands" had stood on eighteen pages running, unread (OR-12834; impatient-presser-v3-8, P20 to P37): a
// warning is said once, and again when it changes, and it is still what the page is led by (Glance.need).
// - Why the gold stops is told again whole on coming in to a site, where it is what there is to decide by, and in short
//   on every other page while it does (still); how the company stands is told again there too: "Wenna: filth fever
//   coming on, numbed." had stood on fifty pages of ninety (OR-12914).
// - What bars a way is told again on coming back to where it stands.
// A page taken up from a save tells all of it, for what was told is no part of the save.
export class NeedStood {
  static of(campaign: Campaign, here: string, { state, bars, gold }: Wants): string[] {
    if (!state.length && !bars.length && !gold.length) { return []; }
    const [last] = LedAgain.told(campaign);
    const barred = last?.here === here ? last.wants.bars : [], stopped = this.gold(campaign, here);
    const stands = last && !this.entered(campaign, last.here, here) ? last.wants.state : [];
    return [...state.filter(s => stands.includes(s)), ...bars.filter(b => barred.includes(b)),
      ...gold.filter(g => stopped.includes(g))];
  }
  // Why no row is gold, where it has been told: in short (AimSaid.waiting), on every page while none is. Told once and
  // never again, it had left a player at the edge of a drowned hall for eleven pages with no gold and no word
  // (OR-13051; impatient-presser-v3-9, P74 to P84), and 67 of 468 pages of four led lives so.
  static still(acts: readonly Promoted[], [why]: readonly string[], stood: readonly string[]): string | undefined {
    return why && stood.includes(why) && !acts.some(a => a.continues) ? AimSaid.waiting(why) : undefined;
  }
  // Whether going from one place to another is coming in to a site.
  private static entered(campaign: Campaign, from: string, to: string): boolean {
    const { byId } = EntityIndex.of(campaign.module.entities), site = SiteOutsides.siteOf(byId, to);
    return !!site && SiteOutsides.siteOf(byId, from) !== site;
  }
  // Why the gold stopped, as last told; nothing where the company has come in to a site since.
  private static gold(campaign: Campaign, here: string): readonly string[] {
    for (const page of LedAgain.told(campaign)) {
      if (this.entered(campaign, page.here, here)) { break; }
      if (page.wants.gold.length) { return page.wants.gold; }
    }
    return [];
  }
}
