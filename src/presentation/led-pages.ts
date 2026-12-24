// A reading of the page changes nothing (OR-2052, DR-387): what is led again (LedAgain) and what is passed over
// (LedUnchosen) go by the pages the player was shown, so a reading keeps what it led beside itself, and only a page
// shown (Narrator.shown: the page's frame, the terminal's scene, a served view) writes it to that memory. Each had been
// written as the page was worked out: a card opened, or the page read ahead while the player still read, told it as an
// opening, and rows no page had drawn stood in the memory in place of those the player saw, on a third of a country's
// turns, or not, as the reading ahead came through before the next press.
export class LedPages {
  private static readonly read = new WeakMap<object, () => void>();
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
