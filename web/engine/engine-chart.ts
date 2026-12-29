import type { Frame } from '../../src/creation/protocol';
import { ChartLaid, type ChartSent } from '../../src/frame/chart-laid';
import { ChartPlans } from '../../src/frame/chart-plans';
import { Itineraries } from '../../src/presentation/itinerary';
import { KnownWays, type Over } from '../../src/presentation/known-ways';
import { PlayCensus } from '../../src/presentation/play-census';
import type { Screen } from '../../src/presentation/screen-types';
import type { PlaySession } from '../../src/session/play-session';
import { EngineBetween, type Standing } from './engine-between';

// The map's chart, laid for a life that has the map once each frame has gone (EngineBetween), and sent by itself
// (Message chart), so that it is there when the map is opened; and there and then, where the map is opened before it
// has come (Request chart). It had been laid within every frame, the map open or not (OR-11326).
export class EngineChart extends EngineBetween {
  protected readonly called = 'chart';
  protected wanted(): boolean { return this.of(this.host().frame) !== undefined; }
  // The searches of the ways its journeys are laid by, each by itself and after the ways it goes over: they are most of
  // what it takes, and the ways across the open country as much again as the first search over them (OR-12924: read
  // with it, 45 ms in one piece, and a life's first press had waited behind it).
  private static readonly searches: Over[] = [{}, { clear: true }, { clear: true, roam: true }, { roam: true }];
  // And its journeys, planned a few at a time (ChartPlans), and the chart worked out from them, before it is sent; none
  // of it where the chart is kept.
  private readonly plans = new WeakMap<Screen, ChartPlans>();
  protected *steps({ session: { campaign }, frame }: Standing): Iterator<void> {
    const { at, inside } = Itineraries.standing(campaign);
    if (inside) { return; }
    for (const over of EngineChart.searches) {
      campaign.within(() => KnownWays.every(campaign, over.roam));
      yield;
      campaign.within(() => KnownWays.tree(campaign, at, over));
      yield;
    }
    const screen = this.of(frame)?.screen;
    if (!screen || Itineraries.chartKept(campaign, screen)) { return; }
    const plans = new ChartPlans(campaign, screen);
    this.plans.set(screen, plans);
    yield* plans.steps();
    yield;
    Itineraries.charted(campaign, screen, plans);
    yield;
  }
  protected laid({ session, frame }: Standing): void {
    const shown = this.of(frame);
    if (shown) { this.post({ kind: 'chart', chart: this.chart(session, shown) }); }
  }
  // Asked for by the page: what is left of it laid at once. None where the frame wants none, or it could not be laid.
  async now(): Promise<ChartSent | null> {
    this.stop();
    const { session, frame } = await this.clear(), shown = this.of(frame);
    if (!session || !shown) { return null; }
    try { return session.spend('background', () => this.chart(session, shown)); }
    catch (error) { PlayCensus.counted(error, this.called); return null; }
  }
  // The frame whose chart is still to come: never a fight's, over which no map is opened till it has ended.
  private of(frame?: Frame): Frame | undefined {
    return frame && ChartLaid.wanted(frame) && (!frame.combat || frame.combat.outcome) ? frame : undefined;
  }
  private chart(session: PlaySession, frame: Frame): ChartSent {
    return ChartLaid.of(frame, Itineraries.charted(session.campaign, frame.screen, this.plans.get(frame.screen)));
  }
}
