import type { SlotReads } from 'kyr-lang';
import type { KeptList } from './kept-joins';

// What was read of each list and each name's entries the slots held, against the game's as it stood when it was last
// kept (JoinOrder's): kept again after every act, most are not written between; and slots held back one after another
// hold most of them the same, read once for them all (each slot's own had a new life's first save read two million
// entries for the hundred and seventy-five thousand there were, 0.1 to 0.4 s in one piece: OR-10803).
export class SlotsRead {
  readonly lists = new Map<readonly unknown[], [readonly unknown[], KeptList]>();
  readonly names: SlotReads = new Map();
}
