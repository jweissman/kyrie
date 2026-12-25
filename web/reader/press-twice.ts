// The choice just read, so that a second press of it takes it (OR-11208): creation says "press one to read of it; hold
// it, or press it again, to take it", and a second click or tap had only read it again, however often; Enter alone took
// it, in the Spectrum. One choice is read at a time, whatever draws it (a card, then its row beside its open page), and
// is let go when another is read, when one is taken, and when the screen changes (PressGuard.changed).
export class PressTwice {
  // A second press comes this long after the first at the least, in milliseconds: a double click is one press doubled
  // by the hand's habit, and takes nothing it has not had time to read.
  static readonly apart = 350;
  static clock: () => number = () => performance.now();
  private static last?: { id: string; at: number };
  // When the press being answered was made, by its own event: two presses a page was too busy to hear are answered one
  // upon the other, however far apart the hand made them.
  private static made?: number;
  static heard(at: number) { PressTwice.made = at; }
  private static now(): number {
    const at = PressTwice.made ?? PressTwice.clock();
    PressTwice.made = undefined;
    return at;
  }
  // A press that reads this choice; whether it takes it, being its second.
  static taken(id: string): boolean {
    const was = PressTwice.last, now = PressTwice.now();
    if (was?.id !== id) { PressTwice.last = { id, at: now }; return false; }
    if (now - was.at < PressTwice.apart) { return false; }
    PressTwice.last = undefined;
    return true;
  }
  // Read some other way (a book's page turned to it, the keys): its next press is its second.
  static read(id: string) { PressTwice.last = { id, at: PressTwice.clock() }; }
  static clear() { PressTwice.last = undefined; }
}
