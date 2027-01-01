import type { Entity } from 'kyr-lang';
import type { Itinerary } from './itinerary';
import type { Leg } from './known-ways';
import { Overland } from './overland';
import type { Screen } from './screen-types';

// A journey as the page is given it: each place by its name, and its legs told.
export class JourneyRows {
  static named(d: Itinerary, names: Map<string, Entity>): NonNullable<Screen['destinations']>[number] {
    return { id: d.id, name: names.get(d.id)?.name ?? d.name, minutes: d.minutes, ...d.out ? { out: d.out } : {},
      ...d.toward ? { toward: d.toward } : {}, ...d.site ? { site: d.site } : {}, ...d.round ? { round: true } : {},
      ...d.aim ? { aim: true } : {}, ...d.down ? { down: true } : {},
      legs: this.told(d.legs, id => names.get(id)?.name ?? id), stops: d.legs.map(l => l.to) };
  }
  // The legs of a journey as the page tells them: by each way, to the place it comes to by its name, and one stretch
  // of wild country after another by the same way one leg, their times together (a plan across Beorquudu had said
  // "By the way across country to among the trees of Beorquudu" seven times over: the navigation review).
  static told(legs: Leg[], name: (id: string) => string): { way: string; to: string; minutes: number }[] {
    const out: { way: string; to: string; minutes: number }[] = [];
    for (const l of legs) {
      // Water not yet seen, reckoned open country (see Overland.unseen), is no place to be named.
      const said = name(l.to), to = said === l.to && Overland.reckoned(l.passage) ? Overland.unknown : said;
      const last = out.at(-1);
      if (last?.way === l.way && last.to === to) { last.minutes += l.minutes; }
      else { out.push({ way: l.way, to, minutes: l.minutes }); }
    }
    return out;
  }
}
