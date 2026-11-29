import type { Campaign } from '../campaign/campaign';
import type { Screen } from './screen-types';
import { Marks } from './marks';

// The places the company was turned back from, as it last stood at their door: a room whose dwellers, drawn out, the
// page reckons could end the company (Marks.dreaded), never led into (Affordances), or a way with a hazard on it still
// (a rune across the north recess's door, looked at and left). The way that leads on to the unseen
// (LeadsOn) is never toward one of these while it is so: the barrow's recess, its robbers' captain dreaded at the
// cross-chamber's door, had been led toward from the stair, the forecourt and the long passage, and the company led
// back out of the barrow each time, over and over (OR-2833: the monk wandered its rooms without leading on). Read at
// each place the company stands in, as the page reads it; another look at the door (the company stronger, the
// dwellers gone) says again.
export class Shunned {
  private static readonly kept = new WeakMap<object, Map<string, boolean>>();
  // What the screen says of each way here: dreaded or not.
  static seen(campaign: Campaign, screen: Pick<Screen, 'exits'>): void {
    const by = this.kept.get(campaign.module) ?? this.kept.set(campaign.module, new Map()).get(campaign.module)!;
    for (const e of screen.exits) { if (!e.visited) { by.set(e.destination.id, Marks.dreaded(e.acts) || !!e.hazard); } }
  }
  static has(campaign: Campaign, place: string): boolean { return this.kept.get(campaign.module)?.get(place) === true; }
}
