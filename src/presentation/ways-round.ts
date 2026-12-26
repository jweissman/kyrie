import type { Leg, Over } from './known-ways';
import { LandModel } from './land-model';

interface Laid { legs: readonly Leg[] }
// What holds a place the company has been warned off, by name, where something does (Guarded.beyond).
type Held = (place: string) => string | undefined;
// A stretch of open country a journey would be stopped in, and what holds it.
export interface Stopped { room: string; keeper: string; step: false }
// Journeys laid round open country the company has been warned off (OR-12000). A warrior's journey to Stonekeep was
// laid through a three-horn's heath, turned back there, and laid through it again from the next stretch, round for
// good. Now it goes by another way the company knows (round); where none is known the aim is said to be barred, by what
// and where (stopped: AimAside.guarded), and what else is held or near leads.
export class WaysRound {
  // The first stretch of open country on a way, short of its end, where the company has been warned off by something it
  // reckons beyond it that is there still: nothing on past it is offered there (Engaged.rows). In a town, or on a road
  // through one, whoever warns is walked past.
  static stopped(held: Held, way?: Laid): Stopped | undefined {
    for (const { to: room } of way?.legs.slice(0, -1) ?? []) {
      const keeper = LandModel.tract.test(room) ? held(room) : undefined;
      if (keeper) { return { room, keeper, step: false }; }
    }
    return undefined;
  }
  // The first of such stretches on any of several ways (laid), which are laid only for a company that something it has
  // been warned off by keeps out of open country it has walked: a journey had been planned to every step of the aim's,
  // each turn, to find nothing on it (OR-12075).
  static barred(held: Held, been: Iterable<string>, laid: () => readonly (Laid | undefined)[]): Stopped | undefined {
    if (![...been].some(p => LandModel.tract.test(p) && held(p))) { return undefined; }
    return laid().flatMap(way => this.stopped(held, way) ?? [])[0];
  }
  // The same journey laid again (by) into none of those; the quick one where every way known goes through some.
  static of<T extends Laid>(held: Held, quick: T | undefined, by: (over: Over) => T | undefined):
    T | undefined {
    const but = new Set<string>();
    for (let way = quick, at = this.stopped(held, way); way; at = this.stopped(held, way)) {
      if (!at) { return way; }
      but.add(at.room);
      way = by({ but });
    }
    return quick;
  }
}
