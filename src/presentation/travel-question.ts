// Layer: the generic player (presentation). Knows no setting; reads the glance and the screen the engine made, never a
// client's state. TB-09's first activity: travel as an engine question.
import type { Screen } from './screen-types';
import type { CampaignView } from '../campaign-view';
import type { Glance } from './glance-types';
import { Itineraries } from './itinerary';
import { MapRows } from './map-rows';
import { Surfaces } from './surfaces';

// Where the company may set out for from here, asked by the engine for every client: its words, and a row a place,
// each with the command that sets out (travel:<place>, or a way's go(…)), its minutes and the kind of journey it is.
// The terminal had planned its own (TB-09: travel: rows made from the screen's destinations, the town's places and the
// roads, crossings from LandCrossing, and the glance's onward ways, then folded by JourneyFold), beside the page's
// map, which reads MapRows; both now read this, one list, in the engine's order. Why a journey stopped is the
// engine's too (Travel.go's stopped: Frame.travel, PlaySession.journeyed).
export type TravelKind = 'onward' | 'town' | 'known' | 'roads' | 'across';
export interface TravelRow { id: string; label: string; command: string; place: string; minutes: number;
  kind: TravelKind }
export interface Asked { question: string; rows: TravelRow[] }
export class TravelQuestion {
  static readonly asked = 'Where to?';
  // The leaf with its travel question, where it has a glance: asked of a screen charted (Itineraries.charted, the
  // map's places planned), by a client that draws the map; within the campaign's installation, where one is given.
  // Always a new leaf, which its client may head as its own: the narrator's is the revision's (Narrator.leaf).
  static on<L extends { glance?: Glance }>(leaf: L, screen: Screen, campaign?: Pick<CampaignView, 'within'>):
    L & { travel?: Asked } {
    const g = leaf.glance;
    if (!g) { return { ...leaf }; }
    const of = this.of.bind(this, g, screen);
    return { ...leaf, travel: campaign ? campaign.within(of) : of() };
  }
  // For a client that lists the map's journeys among its choices at every turn, having no map to open (the terminal):
  // asked of the chart where the map is had, else of the journeys a frame has (Itineraries.framed).
  static listed<L extends { glance?: Glance }>(leaf: L, screen: Screen, campaign: CampaignView):
    L & { travel?: Asked } {
    const had = Surfaces.has(screen, 'the_map');
    return this.on(leaf, had ? Itineraries.charted(campaign, screen) : Itineraries.framed(campaign, screen), campaign);
  }
  static of(glance: Glance, screen: Screen): Asked {
    const led = new Set([...glance.acts.map(a => a.command), glance.next?.command].filter(c => c !== undefined));
    const lists: [TravelKind, { id: string }[] | undefined][] = [['town', screen.around], ['known', screen.destinations],
      ['roads', screen.roads]];
    const rows = MapRows.of(glance, screen).map(r => {
      const command = r.row.does ?? r.row.id;
      const kind = led.has(command) ? 'onward' : lists.find(([, ds]) => ds?.some(d => d.id === r.place))?.[0] ?? 'across';
      return { id: r.row.id, label: r.row.label, command, place: r.place, minutes: r.minutes, kind };
    });
    return { question: this.asked, rows };
  }
}
