import { HallClock } from './hall-clock';
import type { Likeness, Place } from './hall-types';

// Fork alone in the signature: for a while there are two of whoever plays. The other stands where the signature was let
// go, and whatever goes off by itself goes off from there as well.
export class HallDouble {
  private static readonly lasts = 6;
  private one?: Likeness & { until: number };
  signed(at: Place, tick: number): void {
    this.one = { id: 'double', as: 'double', at, until: tick + HallDouble.lasts * HallClock.ticks };
  }
  on(tick: number): void { if (this.one && tick >= this.one.until) { this.one = undefined; } }
  get all(): readonly Likeness[] { return this.one ? [this.one] : []; }
}
