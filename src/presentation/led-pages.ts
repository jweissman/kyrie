import type { CampaignView } from '../campaign-view';
import type { Candidate } from './promotion';
import type { Promoted } from './glance-types';
import { LedAgain } from './led-again';
import { LedUnchosen } from './led-unchosen';

// What one page leads with, as a reading of it found: its acts, the four it offers first, and every candidate it drew.
export interface LedPage { here: string; acts: readonly Promoted[]; cands: readonly Candidate[];
  four: Parameters<typeof LedUnchosen.led>[2] }
// A reading of the page changes nothing (OR-2052, DR-387): what is led again (LedAgain) and what is passed over
// (LedUnchosen) go by the pages the player was shown, so a reading keeps what it led beside itself, and only a page
// shown (Narrator.shown: the page's frame, the terminal's scene, a served view) writes it to that memory. Each had been
// written as the page was worked out: a card opened, or the page read ahead while the player still read, told it as an
// opening, and rows no page had drawn stood in the memory in place of those the player saw, on a third of a country's
// turns, or not, as the reading ahead came through before the next press.
export class LedPages {
  private static readonly read = new WeakMap<object, LedPage>();
  static with<T extends object>(reading: T, page: LedPage | undefined): T {
    if (page) { this.read.set(reading, page); }
    return reading;
  }
  static of(reading: object): LedPage | undefined { return this.read.get(reading); }
  static shown<T extends object>(campaign: CampaignView, reading: T): T {
    const page = this.of(reading);
    if (page) {
      LedAgain.led(campaign, page.acts, page.cands);
      LedUnchosen.led(campaign, page.here, page.four, page.cands);
    }
    return reading;
  }
}
