// What a band does with a telling longer than its three lines (OR-14112), tried two ways. Grown: it goes up over the
// painting's foot, to two fifths of the window at the most, and settles to three lines once the reader turns to the
// choices, by a key or by the hand; a press on it brings it up again. Held: it never stands higher than three lines,
// and a press on it, or Space, goes on to the next three, as an old game's log did. Either way the choices stand
// still.
export type TellingWay = 'grown' | 'held';
export class ClassicalTelling {
  static readonly ways: readonly TellingWay[] = ['grown', 'held'];
  static column(): HTMLElement | null { return document.querySelector('.focus .told-col'); }
  private static way(): TellingWay { return document.documentElement.dataset.telling === 'held' ? 'held' : 'grown'; }
  // The reader has turned to the choices: a grown band settles to its first three lines.
  static settle() {
    const told = ClassicalTelling.column();
    if (!told || ClassicalTelling.way() !== 'grown') { return; }
    told.scrollTop = 0;
    document.documentElement.dataset.settled = 'true';
  }
  // The telling is pressed.
  static press() {
    const told = ClassicalTelling.column();
    if (!told) { return; }
    if (ClassicalTelling.way() === 'grown') { delete document.documentElement.dataset.settled; told.scrollTop = 0; return; }
    told.scrollTop = ClassicalTelling.on({ top: told.scrollTop, seen: told.clientHeight, whole: told.scrollHeight });
  }
  // Where the next lines begin: as many on as are seen, and from the foot round to the head.
  static on({ top, seen, whole }: { top: number; seen: number; whole: number }): number {
    return top + seen >= whole - 2 ? 0 : Math.min(top + seen, whole - seen);
  }
}
