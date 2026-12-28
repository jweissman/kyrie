import { Guarded } from './guarded';
import { Itineraries, type Itinerary } from './itinerary';
import { KnownWays, type Leg } from './known-ways';
import { Overland } from './overland';
import type { PlayerRevision } from './player-revision';

type Read = Pick<PlayerRevision, 'campaign'>;

// The way a journey is set out on by (Travel), read by the page that leads one too.
export class JourneyLaid {
  // The quickest known, but gone round a way there is no coming back by, before which a journey stops, where there is a
  // way round it (OR-11321: a walk had been led to an ore pass and refused, over and over). Asked here alone, of the
  // one journey set out on: the map's forty ask no such thing.
  static of({ campaign }: Read, destination: string): Itinerary | undefined {
    const quick = Itineraries.plan(campaign, destination);
    if (!quick?.legs.some(l => this.drop({ campaign }, l))) { return quick; }
    const roam = quick.legs.some(l => Overland.reckoned(l.passage));
    for (const clear of [true, false]) {
      const round = Guarded.round(campaign, quick.legs[0]!.from, quick, { clear, roam });
      if (round) { return { ...quick, legs: round.legs, minutes: round.minutes }; }
    }
    return quick;
  }
  // Whether it goes nowhere: its first leg is a way there is no coming back by, which is the player's to take. At the
  // head of an ore pass, the room behind held by what the company could fall to, the way home was gold five times
  // running, and pressed, came to nothing (OR-13053; the led lives of 28 December, talirawe's cleric).
  static halts(at: Read, destination: string): boolean {
    const first = this.of(at, destination)?.legs[0];
    return !!first && this.drop(at, first);
  }
  private static drop({ campaign }: Read, { from, passage }: Pick<Leg, 'from' | 'passage'>): boolean {
    return (KnownWays.graph(campaign).get(from) ?? []).some(w => w.passage === passage && w.oneWay);
  }
}
