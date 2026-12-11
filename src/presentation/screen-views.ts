import { WorldMemo } from 'kyr-lang';
import type { Campaign } from '../campaign/campaign';
import { Costs } from '../costs';
import { KnownWays } from './known-ways';
import { KeptParts } from './kept-parts';
import type { Screen } from './screen-types';

type Laid = Partial<Screen>;
// A view of the screen a client draws only in some turns: what it lays on the screen, worked out from the campaign
// and the screen as built (whole: afresh, nothing kept, for the oracle).
interface View { lay(campaign: Campaign, screen: Screen): Laid; whole(campaign: Campaign, screen: Screen): Laid }
export type ViewName = 'chart';

// The page's views worked out when drawn (OR-8587; doc/architecture/mission-22/beta/ply-framework-2026-12-14.md):
// each registered by its name, worked out only where a client asks to draw it (the page's host as it frames a turn,
// EngineHost.frame), never by every turn's screen (ScreenModel.build), and kept from one world to the next while
// nothing it read has been written (KeptParts: KeptReading's read sets). The runner, the terminal and the rules
// draw none of them, and so ask nothing of the world for them. A view laid is a new screen, the screen built never
// changed (as Itineraries.charted lays the map's journeys).
// oracle: every view laid is worked out whole beside it, nothing kept, and a view that differs is thrown, as
// CheckedActions.oracle holds the kept legal actions to the full recompute.
export class ScreenViews {
  static oracle = false;
  // The views by name. The chart: the plan of the rooms about the company, which the page draws for a site's rooms
  // and a level's plan (web/compositions: folio, inhabited; the reader's plan view), and nothing else reads.
  private static readonly views: Record<ViewName, View> = {
    chart: { lay: ScreenViews.chart.bind(ScreenViews, false), whole: ScreenViews.chart.bind(ScreenViews, true) } };
  static readonly names = Object.keys(this.views) as ViewName[];
  // The screen with the views named laid on it (every view, where none is named): a new screen, each view's part the
  // one kept while nothing it read was written (the rooms' plan the same object: ChartHere.same).
  static drawn(campaign: Campaign, screen: Screen, names: readonly ViewName[] = this.names): Screen {
    const parts = names.map(n => Costs.time('view', () => campaign.within(() => this.views[n].lay(campaign, screen)),
      { id: n }));
    if (this.oracle) { names.forEach((n, i) => { this.held(n, parts[i]!, campaign, screen); }); }
    return Object.assign({ ...screen }, ...parts) as Screen;
  }
  // The view kept is the view worked out whole, nothing kept (see oracle).
  private static held(name: ViewName, laid: Laid, campaign: Campaign, screen: Screen): void {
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
  private static chart(whole: boolean, campaign: Campaign, screen: Screen): Laid {
    const visited = new Set(screen.map.filter(p => p.visited).map(p => p.id));
    return KnownWays.rooms(campaign, { visited, here: screen.place.id }, whole);
  }
}
