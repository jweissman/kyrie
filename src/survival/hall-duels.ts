import { HallClock } from './hall-clock';

// Who comes alone, at a time of its own, and not in a band (HallBands).
// When a captain with a spear comes into a run (DR-745, OR-14394): one at a time, never before a level at which whoever
// plays has the means to fight one, and another a while after the last is down.
export class HallDuels {
  static readonly is = { level: 8, first: 6, again: 40 } as const;
  // While one is there, no more than this part of all the others come, so that a run is as hard with them as without.
  static readonly others = 0.5;
  private next?: number;
  // By those times, or by another's: from which level, how long after that is come to, and how long after the last.
  constructor(private readonly when: { level: number; first: number; again: number } = HallDuels.is) {}
  // Whether one comes in at a tick, with so many of them there. others: how many there are of those that it does not
  // come beside. It waits for them, and a breath more; and they wait for none of it, or the two would share one clock,
  // and whichever is the sooner back would be the only one that ever came.
  comes(tick: number, level: number, here: number, others = 0): boolean {
    const { level: least, first, again } = this.when;
    if (level < least) { return false; }
    this.next ??= tick + first * HallClock.ticks;
    if (here) { this.next = tick + again * HallClock.ticks; return false; }
    if (others) { this.next = Math.max(this.next, tick + first * HallClock.ticks); return false; }
    return tick >= this.next;
  }
}
