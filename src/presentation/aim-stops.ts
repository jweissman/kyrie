import type { AimWays } from './aim-stand';
import type { Screen } from './screen-types';
import type { Candidate } from './promotion';
import { AimStride } from './aim-stride';

// Where the aim followed came to a stop is said alike from everywhere (LedAgain.stopped): its gold leads to no place,
// and through none, whose own page last said that the aim goes no further there, until something besides walking has
// been done. Each place had read the aim for itself, and the two ends of a way pointed at each other: the back-stone
// said that the stair's foot was beyond the company, the forecourt that the barrow was still to be explored, by the
// back-stone; the road below Joygate led to Joygate, where the aim waited (the led lives taken apart, OR-11102).
export class AimStops {
  constructor(private readonly screen: Screen, private readonly ways: AimWays) {}
  // What stands where a row's way comes to such a place, said from here; none where it comes to none. One held stands
  // on every way through it; one with nothing known to go on by, only while no way the company knows goes on from it
  // to the aim's step.
  said(row: Pick<Candidate, 'exit' | 'choice'> | undefined): string | undefined {
    const to = row && AimStride.to(this.screen, row);
    if (!to) { return undefined; }
    // A journey goes through every place of the way to where it ends, a place or a whole site: from the road, the way
    // back to a House whose landing had said that its rest lies past more than the company can take was gold, and out
    // of it again, round and round (OR-417).
    const on = this.ways.from(this.screen.place.id), from = on.findIndex(p => this.ways.within(p, to));
    for (const place of from < 0 ? [to] : row.choice.startsWith('travel:') ? on : on.slice(from)) {
      const stop = this.ways.stopped(place);
      if (stop?.held) { return stop.said; }
      if (stop && !this.ways.from(place).length) {
        return `Nothing at ${this.ways.byId.get(place)?.name ?? place} bears on your aim now: `
          + 'what it waits on is still to be found.';
      }
    }
    return undefined;
  }
  // The same of the first of the rows that act on the lead's step.
  ended(acting: readonly Candidate[]): string | undefined { return acting.map(c => this.said(c)).find(Boolean); }
}
