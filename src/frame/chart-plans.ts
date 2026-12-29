import type { CampaignView } from '../campaign-view';
import { CampaignReading, type Moment } from '../presentation/campaign-reading';
import { Itineraries, type Itinerary, type Laying } from '../presentation/itinerary';
import { KeptParts, type Ahead } from '../presentation/kept-parts';
import { LaidOnce } from '../presentation/laid-once';
import type { Screen } from '../presentation/screen-types';

type Plans = ReadonlyMap<string, Itinerary | undefined>;
// The journeys of the map's chart (Itineraries.charted), planned a few at a time ahead of it, so that a press is heard
// between them. A first town's country has some 240 places to plan to, and a chart that planned to them all as it was
// laid was one piece of 30 to 95 ms on CI: a life's first press, made as soon as its page was read, had waited behind
// it (OR-13486). The chart is then worked out as it always was, from these: the same journeys in the same order, kept
// by the same reads. Of a campaign that no longer stands as it did when they were planned, none is used.
export class ChartPlans implements Laying {
  // How many are planned before a press can be heard: a few milliseconds' worth.
  static readonly piece = 8;
  private readonly pieces = new Map<string, { key: string; plans: Ahead<Plans> }>();
  private readonly moment: Moment;
  constructor(private readonly campaign: CampaignView, private readonly screen: Screen) {
    this.moment = CampaignReading.moment(campaign);
  }
  *steps(): Generator<void> {
    const ids = this.places(), { piece } = ChartPlans, { campaign } = this;
    const planned = LaidOnce.within(this.planned.bind(this));
    for (let i = 0; i < ids.length; i += piece) {
      yield;
      const some = ids.slice(i, i + piece);
      const plans = campaign.within(() => KeptParts.ahead(this.moment.world, () => planned(some)));
      for (const id of some) { this.pieces.set(id, { key: `planned|${i}`, plans }); }
    }
  }
  // How the chart lays each: by its plan made ahead, or planned as it is asked for.
  get lay(): (id: string) => Itinerary | undefined {
    const still = KeptParts.keeping && CampaignReading.stands(this.campaign, this.moment);
    return still ? this.had.bind(this) : this.plan.bind(this);
  }
  private had(id: string): Itinerary | undefined {
    const piece = this.pieces.get(id);
    if (!piece) { return this.plan(id); }
    return LaidOnce.of(piece.key, () => KeptParts.had(this.moment.world, piece.plans)).get(id);
  }
  private plan(id: string): Itinerary | undefined { return Itineraries.plan(this.campaign, id); }
  private planned(ids: readonly string[]): Plans { return new Map(ids.map(id => [id, this.plan(id)])); }
  // Every place the chart will ask for a plan to, each once: what it asks is asked of the same lists.
  private places(): string[] {
    const { campaign, screen: { region, around = [] } } = this, places = new Set<string>();
    const asked: Laying = { lay: this.asking.bind(undefined, places) };
    campaign.within(() => {
      if (region?.land?.tracts) {
        Itineraries.destinations(campaign, asked);
        Itineraries.roads(campaign, [], asked);
      }
      Itineraries.mapped(campaign, region, new Set(around.map(d => d.id)), asked);
    });
    return [...places];
  }
  private asking(this: void, places: Set<string>, id: string): undefined { places.add(id); }
}
