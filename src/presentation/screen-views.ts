import { WorldMemo } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Costs } from '../costs';
import type { Focus } from '../session/focus';
import { Services } from './services';
import { HexView } from './hex-view';
import { KnownWays } from './known-ways';
import { KeptParts } from './kept-parts';
import { KnownNames } from './known-names';
import type { Screen } from './screen-types';

type Laid = Partial<Screen>;
// A view of the screen a client draws only in some turns: what it lays on the screen, worked out from the campaign
// and the screen as built (whole: afresh, nothing kept, for the oracle).
interface View { lay(campaign: CampaignView, screen: Screen): Laid;
  whole(campaign: CampaignView, screen: Screen): Laid }
export type ViewName = 'chart' | 'hex' | 'trade' | 'services';

// The page's views worked out when drawn (OR-8587;
// doc/architecture/mission-22/beta/ply-framework-2026-12-14.md (archived: docs-prune-2026-12-28)):
// each registered by its name, worked out only where a step draws it, never by every turn's screen
// (ScreenModel.build), and kept from one world to the next while nothing it read has been written (KeptParts:
// KeptReading's read sets). Which views a step draws is the engine's (drawing: the question's focus), laid for every
// client alike as the question is asked (QuestionAsked); the rooms' plan, which no client but the page draws, the
// page's host lays as it frames a turn (EngineHost.frame). A view laid is a new screen, the screen built never
// changed (as Itineraries.charted lays the map's journeys).
// oracle: every view laid is worked out whole beside it, nothing kept, and a view that differs is thrown, as
// CheckedActions.oracle holds the kept legal actions to the full recompute.
export class ScreenViews {
  static oracle = false;
  // The views by name.
  // chart: the plan of the rooms about the company, which the page draws for a site's rooms and a level's plan
  //   (web/compositions: folio, inhabited; the reader's plan view), and nothing else reads.
  // hex: the hex the company is in, as it knows it (HexView), which the party's aside holds (PartyAside); read only,
  //   and no row of any page's. Laid where a client draws it (the terminal's aside), never on the page's every frame:
  //   the whole hex laid out held a life's first page 200 ms longer, and nothing on the page drew it (OR-11323).
  // trade: every counter where the company stands (TradeModel), drawn by a talk (TalkQuestion's wares, the page's
  //   talk), never by the place's own page: a still turn in a town had read every merchant's shelf for nothing.
  // services: where in the town food, light, gear and remedies are found (Services), which no step draws now (the
  //   page's HerePane.Services and Wayfinder's keepers are mounted nowhere): every turn in a town had read every
  //   counter of every room of it for them.
  private static readonly views: Record<ViewName, View> = {
    chart: { lay: ScreenViews.chart.bind(ScreenViews, false), whole: ScreenViews.chart.bind(ScreenViews, true) },
    hex: { lay: ScreenViews.hex.bind(ScreenViews, false), whole: ScreenViews.hex.bind(ScreenViews, true) },
    trade: { lay: ScreenViews.trade.bind(ScreenViews, false), whole: ScreenViews.trade.bind(ScreenViews, true) },
    services: { lay: ScreenViews.services, whole: ScreenViews.services } };
  static readonly names = Object.keys(this.views) as ViewName[];
  // The screen with the views the page draws on every frame it is given laid on it (the page's host:
  // EngineHost.frame), whatever its step: the rooms' plan.
  static paged(campaign: CampaignView, screen: Screen): Screen { return this.drawn(campaign, screen, ['chart']); }
  // The views the step asked draws, for every client (the engine's, never a client's own): a talk, the counters
  // where it is held (the wares bought and sold in it); the place's page, none.
  static drawing(focus: Focus): ViewName[] { return focus.kind === 'talk' ? ['trade'] : []; }
  // Each view by the part of the screen it lays: a screen that holds it has it laid already, and is asked again for
  // it as the same screen (its menu kept with it: MenuTree.kept), as a question turned with nothing done (a page of
  // a talk) asks it.
  private static readonly lays: Record<ViewName, keyof Screen> = { chart: 'chart', hex: 'hex', trade: 'trade',
    services: 'services' };
  // The screen with the views named laid on it (every view, where none is named): a new screen, each view's part the
  // one kept while nothing it read was written (the rooms' plan the same object: ChartHere.same). A screen that has
  // every view named laid on it already is given back as it is.
  static drawn(campaign: CampaignView, screen: Screen, names: readonly ViewName[] = this.names): Screen {
    const wanted = names.filter(n => screen[this.lays[n]] === undefined);
    if (!wanted.length) { return screen; }
    const parts = wanted.map(n => Costs.time('view', () => campaign.within(() => this.views[n].lay(campaign, screen)),
      { id: n }));
    if (this.oracle) { wanted.forEach((n, i) => { this.held(n, parts[i]!, campaign, screen); }); }
    return Object.assign({ ...screen }, ...parts) as Screen;
  }
  // The view kept is the view worked out whole, nothing kept (see oracle).
  private static held(name: ViewName, laid: Laid, campaign: CampaignView, screen: Screen): void {
    const whole = this.afresh(() => campaign.within(() => this.views[name].whole(campaign, screen)));
    const [a, b] = [JSON.stringify(laid), JSON.stringify(whole)];
    if (a !== b) { throw new Error(`the ${name} view kept is not the view worked out whole:\n${a}\n${b}`); }
  }
  private static afresh<T>(read: () => T): T {
    const keeping = KeptParts.keeping, carrying = WorldMemo.carrying;
    KeptParts.keeping = false; WorldMemo.carrying = false;
    try { return read(); } finally { KeptParts.keeping = keeping; WorldMemo.carrying = carrying; }
  }
  // The rooms' plan, from where the screen says the company stands and has been (Screen.place, Screen.map); whole,
  // the chart drawn afresh as the screen had drawn it every turn, its rooms alone.
  // Asked of the knowledge door's known ways (KnownWays.rooms), never of the world here.
  private static chart(whole: boolean, campaign: CampaignView, screen: Screen): Laid {
    const visited = new Set(screen.map.filter(p => p.visited).map(p => p.id));
    return KnownWays.rooms(campaign, { visited, here: screen.place.id }, whole);
  }
  // The hex, from where the screen says the company stands (HexView).
  private static hex(whole: boolean, campaign: CampaignView, screen: Screen): Laid {
    const hex = HexView.of(campaign, screen.place.id, whole);
    return hex ? { hex } : {};
  }
  // The counters where the company stands (none where it stands nowhere), kept from one world to the next while
  // nothing they read is written and every name they word is as it was (KeptParts); whole, read afresh.
  private static trade(whole: boolean, campaign: CampaignView, screen: Screen): Laid {
    const here = screen.place.id;
    return { trade: here ? Services.counters(campaign, here, new KnownNames(campaign), whole) : [] };
  }
  // Where in the town what anyone needs is found (Services: kept, and read afresh where nothing is kept).
  private static services(this: void, campaign: CampaignView): Laid {
    return { services: Services.of(campaign, new KnownNames(campaign)) };
  }
}
