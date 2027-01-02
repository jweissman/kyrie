import { HallClock } from './hall-clock';

// When a captain with a spear comes into a run (DR-745, OR-14394): one at a time, never before a level at which whoever
// plays has the means to fight one, and another a while after the last is down.
export class HallDuels {
  static readonly is = { level: 8, first: 6, again: 40 } as const;
  // While one is there, no more than this part of all the others come, so that a run is as hard with them as without.
  static readonly others = 0.5;
  private next?: number;
  // Whether one comes in at a tick, with so many of them there.
  comes(tick: number, level: number, here: number): boolean {
    const { level: least, first, again } = HallDuels.is;
    if (level < least) { return false; }
    this.next ??= tick + first * HallClock.ticks;
    if (here) { this.next = tick + again * HallClock.ticks; return false; }
    return tick >= this.next;
  }
}
