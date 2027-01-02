import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Place } from './hall-types';

// What whoever plays is seen to do by one who answers it (HallCaptain): whether they stand, and for how long they have;
// and whether they come on toward a place.
export class HallReads {
  // How far one goes in a second at the most who stands, in squares; and how much of how they went lately is thought of
  // a tick later.
  private static readonly still = 1.6;
  private static readonly lately = 0.9;
  private was?: Place;
  private went: Place = [0, 0];
  private stood = 0;
  on(at: Place): void {
    const [x, y] = this.was ?? at, { lately, still } = HallReads, part = (1 - lately) * HallClock.ticks;
    this.was = at;
    this.went = [this.went[0] * lately + (at[0] - x) * part, this.went[1] * lately + (at[1] - y) * part];
    this.stood = Math.hypot(...this.went) < still ? this.stood + 1 : 0;
  }
  // Whether they have stood for so many seconds.
  stands(seconds: number): boolean { return this.stood >= seconds * HallClock.ticks; }
  // How many squares in a second they come toward somebody who is there, where they are at a place.
  comes(at: Place, to: Place): number {
    const [x, y] = HallSpace.way(at, to);
    return this.went[0] * x + this.went[1] * y;
  }
}
