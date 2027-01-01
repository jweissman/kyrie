import { HallClock } from './hall-clock';
import type { FoeKind } from './hall-types';

// Who else comes into the hall besides the rats, and when (OR-14280, OR-14330). Each kind asks for other feet than the
// last, and comes first at a time of its own, so that in the first five minutes there is always another that has not
// been met. They come by bands, and a band is not made up again while most of it still stands.
export class HallBands {
  // From when a kind comes, and how many seconds from one band to the next; how many are in a band; the most there are
  // at once; and whether they come from all sides and not by the nearest doors.
  private static readonly all: Readonly<Record<Exclude<FoeKind, 'rat'>, { from: number; every: number; band: number;
    most: number; about?: true }>> = {
      slinger: { from: 30, every: 14, band: 1, most: 2 },
      trapper: { from: 60, every: 18, band: 1, most: 2 },
      ogre: { from: 45, every: 25, band: 1, most: 2 },
      goblin: { from: 75, every: 14, band: 6, most: 12 },
      archer: { from: 100, every: 20, band: 2, most: 4 },
      wolf: { from: 135, every: 15, band: 5, most: 10, about: true },
      zombie: { from: 195, every: 30, band: 22, most: 30, about: true },
      adept: { from: 225, every: 16, band: 2, most: 5 },
      gnoll: { from: 255, every: 10, band: 3, most: 9 },
    };
  // Those who come in at a tick, with so many of each kind here; each of a band by itself.
  static come(tick: number, here: (kind: FoeKind) => number): { kind: FoeKind; about: boolean }[] {
    return Object.entries(this.all).flatMap(([name, { from, every, band, most, about = false }]) => {
      const kind = name as FoeKind, since = tick - from * HallClock.ticks;
      if (since < 0 || since % (every * HallClock.ticks)) { return []; }
      return Array.from({ length: Math.min(band, Math.max(0, most - here(kind))) }, () => ({ kind, about }));
    });
  }
}
