import type { Ended } from './aim-answer';
import type { AimWays } from './aim-stand';
import type { Bar, Stop } from './led-again';
import type { Screen } from './screen-types';
import type { Candidate } from './promotion';
import { AimStride } from './aim-stride';

// Where the aim followed came to a stop is said alike from everywhere (LedAgain.stopped): its gold leads to no place,
// and through none, whose own page last said that the aim goes no further there, until something besides walking has
// been done. Each place had read the aim for itself, and the two ends of a way pointed at each other: the back-stone
// said that the stair's foot was beyond the company, the forecourt that the barrow was still to be explored, by the
// back-stone; the road below Joygate led to Joygate, where the aim waited (the led lives taken apart, OR-11102).
export class AimStops {
  // sooner: whether anything is still to be done before a fight led into last of all.
  constructor(private readonly screen: Screen, private readonly ways: AimWays,
    private readonly sooner?: () => boolean) {}
  // What stands where a row's way comes to such a place, said from here; none where it comes to none. One held stands
  // on every way through it; one with nothing known to go on by, only while no way the company knows, and would be led
  // by, goes on from it to the aim's step.
  said(row: Pick<Candidate, 'exit' | 'choice'> | undefined): string | undefined { return this.of(row)?.said; }
  of(row: Pick<Candidate, 'exit' | 'choice'> | undefined): Ended | undefined {
    const to = row && AimStride.to(this.screen, row);
    if (!to) { return undefined; }
    // A journey goes through every place of the way to where it ends, a place or a whole site: from the road, the way
    // back to a House whose landing had said that its rest lies past more than the company can take was gold, and out
    // of it again, round and round (OR-417).
    const on = this.ways.from(this.screen.place.id), from = on.findIndex(p => this.ways.within(p, to));
    for (const place of from < 0 ? [to] : row.choice.startsWith('travel:') ? on : on.slice(from)) {
      const stop = this.ways.stopped(place);
      // A risk run is none: past the wolf at the shaft head, the gold back by the old stope had stopped there still, at
      // "To the shaft head: your aim's way, at a risk" (OR-11778).
      if (stop && this.holds(stop)) { return stop; }
      if (stop && !stop.held && this.ways.ends(place)) {
        const bar = stop.bar ?? this.ways.wanted;
        // A way shut there is said to be so from here too, and by what: a locked door at the Bridge End had been
        // "nothing bears on your aim" one place on, for thirty pages (OR-12845).
        return { said: bar ? this.still(bar) : this.ways.waits() ?? this.ways.shut(place)
          ?? `Nothing at ${this.ways.name(place)} bears on your aim now: what it waits on is still to be found.` };
      }
    }
    return from < 0 ? undefined : this.further(on);
  }
  // Nor from afar toward the outside of a site within which it was stopped so: sent out of a toll-house for a hand to
  // hire in the town, an hour along the road a warrior was told how far off the toll-house was, and led back to it
  // (OR-13149).
  private further(on: readonly string[]): Ended | undefined {
    return this.ways.further(on.at(-1) ?? this.screen.place.id).flatMap(place => this.ways.stopped(place) ?? [])
      .find(stop => this.holds(stop));
  }
  // What the page has named already as barring the way from here to the aim's step (OR-11542: up the stair from the
  // hall under Palelake, where black water had barred the way, the page said that Palelake was still to be explored,
  // and from its door the gold went back in).
  before(): Bar | undefined {
    return this.ways.over(this.screen.place.id).map(place => this.ways.stopped(place)?.bar).find(Boolean);
  }
  // A bar said again from elsewhere: it, and where, and what it wants, where that is something to be had (OR-11723).
  still({ thing, at, works }: Bar): string {
    const name = this.ways.name(thing), where = this.ways.called(at);
    const bars = `still bars the way${where ? ` at ${where}` : ''}`, wants = works ? undefined : this.ways.wants(thing, bars);
    return wants ?? `${name.charAt(0).toUpperCase()}${name.slice(1)} ${bars}, and `
      + (works ? 'what opens it is still to be worked out.' : 'nothing has opened it yet.');
  }
  // What is beyond the company on the way to the aim's step, said where that was met, no row here going there: the way
  // back to a place just come away from is not led again, nor among the rows (OR-12839, OR-12840: from a barrow's
  // stair, and from the landing of the Numbered House, one room on they were "still to be explored"). Along the whole
  // of that way, and not to its first room alone: two rooms off, they were so again (OR-12842).
  behind(): Ended | undefined {
    const here = this.screen.place.id, from = this.ways.from(here), on = new Set([...this.ways.over(here), ...from]);
    return [...on].flatMap(place => (place !== here && this.ways.stopped(place)) || [])
      .find(stop => this.holds(stop)) ?? this.further(from);
  }
  private holds({ held, risks, last }: Stop): boolean {
    return held && risks !== this.screen.place.id && (!last || (this.sooner?.() ?? true));
  }
  // The same of the first of the rows that act on the lead's step.
  ended(acting: readonly Candidate[]): Ended | undefined { return acting.map(c => this.of(c)).find(Boolean); }
}
