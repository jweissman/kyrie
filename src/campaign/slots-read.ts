import type { SlotReads } from 'kyr-lang';
import type { KeptList } from './kept-joins';
import type { PlacedRead } from './placed-read';

// What was read of each list and each name's entries the slots held, against the game's as it stood when it was last
// kept (JoinOrder's): kept again after every act, most are not written between; and slots held back one after another
// hold most of them the same, read once for them all (each slot's own had a new life's first save read two million
// entries for the hundred and seventy-five thousand there were, 0.1 to 0.4 s in one piece: OR-10803).
export class SlotsRead {
  readonly lists = new Map<readonly unknown[], [readonly unknown[], KeptList]>();
  readonly names: SlotReads = new Map();
  // What the modules taken up before placed (JoinOrder.taken).
  placed?: PlacedRead;
  // Where each entry of a list as it stands is, read once for all the slots of one keep and let go with it (done).
  private readonly at = new Map<readonly unknown[], Map<unknown, number>>();
  places(now: readonly unknown[]): Map<unknown, number> {
    const known = this.at.get(now) ?? new Map(now.map((x, i) => [x, i]));
    this.at.set(now, known); return known;
  }
  done(): void { this.at.clear(); }
}
