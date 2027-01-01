import { HallClock } from './hall-clock';
import type { HallDraws } from './hall-draws';
import type { Ground, Place } from './hall-types';

// How they come (OR-14055): a few at first, and a few more in each ten seconds than in the last, one by one, from just
// out of sight of whoever plays.
export class HallTide {
  // How many there are at first; how many more come in the first ten seconds, and in each ten after, than in those
  // before; and the most there are at once.
  private static readonly first = 5;
  private static readonly more = { at: 9, by: 1, faster: 0.06 } as const;
  static readonly most = 240;
  // How far out of sight one comes in, in squares; and how many places are tried for it.
  private static readonly past = 1.5;
  private static readonly tries = 24;
  private owed = 0;
  private born = 0;
  constructor(private readonly draws: HallDraws, private readonly ground: Ground, private readonly doors:
    readonly Place[]) {}
  // How many come in by a tick, where there are so many already.
  many(tick: number, here: number): number {
    if (!tick) { return HallTide.first; }
    const { at, by, faster } = HallTide.more, tens = 10 * HallClock.ticks, past = Math.floor(tick / tens);
    this.owed = Math.min(HallTide.most - here, this.owed + (at + by * past + faster * past ** 2) / tens);
    const many = Math.max(0, Math.floor(this.owed));
    this.owed -= many;
    return many;
  }
  // Where the next comes in: beyond what is seen, where it can stand; or by a door, where all the hall is seen.
  place([x, y]: Place, [wide, tall]: Place, round: number): { n: number; at: Place } {
    const n = this.born++, { draws, ground: { size = [0, 0] }, ground } = this;
    const [w, h] = [wide + HallTide.past, tall + HallTide.past];
    for (let i = 0; i < HallTide.tries; i++) {
      // Round the edge of what is seen, each part of it as likely as another.
      const along = draws.of('place', n, i) * 2 * (w + h), side = draws.of('side', n, i) < 0.5 ? 1 : -1;
      const at: Place = along < 2 * w ? [x - w + along, y + side * h] : [x + side * w, y - h + along - 2 * w];
      const stood = ground.stood(at, round);
      if (at[0] > 1 && at[1] > 1 && at[0] < size[0] - 1 && at[1] < size[1] - 1
        && Math.hypot(stood[0] - at[0], stood[1] - at[1]) < 0.01) { return { n, at }; }
    }
    return { n, at: this.doors[n % this.doors.length]! };
  }
}
