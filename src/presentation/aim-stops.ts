import type { CampaignView } from '../campaign-view';
import { EntityIndex } from 'kyr-lang';
import type { Screen } from './screen-types';
import type { AimLead } from './aim-lead';
import type { Continuance } from './aim-continuity';
import type { Candidate } from './promotion';
import type { Promoted } from './glance-types';
import { AimActing } from './aim-acting';
import { AimStride } from './aim-stride';
import { LedAgain, type Stop } from './led-again';

// Where the aim followed came to a stop is said alike from everywhere (LedAgain.stopped): its gold leads to no place,
// and through none, whose own page last said that the aim goes no further there, until something besides walking has
// been done. Each place had read the aim for itself, and the two ends of a way pointed at each other: the back-stone
// said that the stair's foot was beyond the company, the forecourt that the barrow was still to be explored, by the
// back-stone; the road below Joygate led to Joygate, where the aim waited (the led lives taken apart, OR-11102).
export class AimStops {
  private static readonly halts = new WeakMap<Continuance, boolean>();
  // A frontier where the aim goes no further from here, marked so: held by what is beyond the company, or not.
  static at<C extends Continuance>(said: C, held: boolean): C {
    this.halts.set(said, held);
    return said;
  }
  // What the page shown leads with now, kept against the next command, and where its aim goes no further from here
  // (LedAgain.led).
  static led(campaign: CampaignView, acts: readonly Promoted[], cands: readonly Candidate[], next?: Continuance) {
    LedAgain.led(campaign, acts, cands, this.of(next));
  }
  // What a page's frontier says of that.
  static of(said: Continuance | undefined): Stop | undefined {
    const held = said && this.halts.get(said);
    return said?.said === undefined || held === undefined ? undefined : { said: said.said, held };
  }
  private readonly led: LedAgain;
  constructor(private readonly campaign: CampaignView, private readonly screen: Screen,
    private readonly lead: AimLead) {
    this.led = LedAgain.of(campaign);
  }
  // What stands where a row's way comes to such a place, said from here; none where it comes to none. One held stands
  // on every way through it; one with nothing known to go on by, only while no way the company knows goes on from it
  // to the aim's step.
  said(row: Pick<Candidate, 'exit' | 'choice'> | undefined): string | undefined {
    const to = row && AimStride.to(this.screen, row);
    if (!to) { return undefined; }
    const on = AimStride.way(this.campaign, this.screen.place.id, this.lead), from = on.indexOf(to);
    for (const place of from < 0 ? [to] : on.slice(from)) {
      const stop = this.led.stopped(place);
      if (stop?.held) { return stop.said; }
      if (stop && !AimStride.way(this.campaign, place, this.lead).length) { return this.nothing(place); }
    }
    return undefined;
  }
  // The same of the first of the rows that act on the lead's step.
  ended(able: Candidate[]): string | undefined {
    return AimActing.of(this.campaign, this.screen, this.lead, able).map(c => this.said(c)).find(Boolean);
  }
  private nothing(place: string): string {
    const name = EntityIndex.of(this.campaign.module.entities).byId.get(place)?.name ?? place;
    return `Nothing at ${name} bears on your aim now: what it waits on is still to be found.`;
  }
}
