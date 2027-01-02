import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Body, Place } from './hall-types';

// Where whoever plays is, how far they see, and which way leads the furthest from them.
interface Ways { you: Place; sees: Place; away(at: Place): Place | undefined }

// The rest of a wave runs, when most of it is down (DR-745): each away from whoever plays by the longest way there is,
// and is gone once it is out of sight. It strikes at nobody, and can be struck.
export class HallRout {
  // How much quicker than it came one goes; how far past what is seen it is gone; and after how many seconds, in a
  // corner that leads nowhere.
  private static readonly is = { quick: 1.7, past: 1, late: 6 } as const;
  private since = 0;
  begins(all: readonly Body[], tick: number): void {
    this.since = tick;
    for (const foe of all) { Object.assign(foe, { flees: true, heads: undefined, to: undefined }); }
  }
  // Where each goes now; and those who are gone.
  on(all: readonly Body[], tick: number, { you, sees: [wide, tall], away }: Ways): Body[] {
    const { quick, past, late } = HallRout.is, over = tick - this.since > late * HallClock.ticks;
    return all.filter(foe => {
      if (!foe.flees) { return false; }
      const [x, y] = [Math.abs(foe.at[0] - you[0]), Math.abs(foe.at[1] - you[1])];
      if (over || x > wide + past || y > tall + past) { return true; }
      foe.quick = quick;
      foe.to = away(foe.at) ?? HallSpace.toward(foe.at, you, -3);
      return false;
    });
  }
}
