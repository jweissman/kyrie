import type { CampaignEvent } from '../record';
import type { Shown } from './led-again';
import type { Drawn } from './led-unchosen';

// What one page told the player of the way on, the one record of it (OR-13908), by its place in the company's log.
// again: the aim followed, what was led for it and why, and where it was said to go no further (LedAgain). four: the
// rows the player had before them and those passed over, the aim there was a row to take up, and the command that would
// (LedUnchosen, HeldWay).
export interface Guided { again?: Shown; four?: Drawn }
// The story the pages were shown in: its log is all that is asked of it.
interface Story { readonly history: readonly CampaignEvent[] }
export type Pages = ReadonlyMap<number, Guided>;
// A reading of the page changes nothing (OR-2052, DR-387): what is led again (LedAgain) and what is passed over
// (LedUnchosen) go by the pages the player was shown, so a reading keeps what it led beside itself, and only a page
// shown (Narrator.shown: the page's frame, the terminal's scene, a served view) writes it to that memory. Each had been
// written as the page was worked out: a card opened, or the page read ahead while the player still read, told it as an
// opening, and rows no page had drawn stood in the memory in place of those the player saw, on a third of a country's
// turns, or not, as the reading ahead came through before the next press.
// A page the engine worked out on its way elsewhere was shown to nobody: of a journey, only the one it ends on is
// (EngineHost.leg), however each leg was told. Written for the legs told whole and not for those told by a receipt, it
// had the same journey end with another act gold (OR-13908).
export class LedPages {
  private static readonly read = new WeakMap<object, () => void>();
  private static readonly guided = new WeakMap<readonly CampaignEvent[], Map<number, Guided>>();
  // The pages shown in this story, each by how many commands had been done when it was.
  static told({ history }: Story): Pages | undefined { return this.guided.get(history); }
  // The last one shown, where none has been done since.
  static last(campaign: Story): Guided | undefined {
    return this.told(campaign)?.get(campaign.history.length);
  }
  // The one place where anything is written to the record.
  static keep({ history }: Story, page: Guided): void {
    const pages = this.guided.get(history) ?? new Map<number, Guided>();
    this.guided.set(history, pages.set(history.length, { ...pages.get(history.length), ...page }));
  }
  // keep: writes what the reading led with to the memory, as Glance has it.
  static with<T extends object>(reading: T, keep: (() => void) | undefined): T {
    if (keep) { this.read.set(reading, keep); }
    return reading;
  }
  static of(reading: object): (() => void) | undefined { return this.read.get(reading); }
  static shown<T extends object>(reading: T): T {
    this.of(reading)?.();
    return reading;
  }
}
