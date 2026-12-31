#!/usr/bin/env bun
// A glance by its parts (OR-8474): the golden walk played, each Glance.of (the place at a glance, its lead and its
// ways, within every frame's narrator's leaf) taken apart by the methods it calls, each its own time alone (see
// JourneyLedger), what no named method takes the glance's own. The mean a glance of each, the largest first, and the
// calls a glance.
// Or (--oubliette) a warrior's life made as the page makes it on the reference seed, walked through the oubliette by
// its gold to its release (FirstHour.made: the condemned's opening, the acts OR-8474's profile read).
//   bun scripts/performance/glance-parts.ts [--all] [--oubliette]
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { Glance } from '../../src/presentation/glance';
import { AimLeads } from '../../src/presentation/aim-leads';
import { AimPlaces } from '../../src/presentation/aim-places';
import { GlanceReading } from '../../src/presentation/glance-reading';
import { WaysLed } from '../../src/presentation/ways-led';
import { AimRoute } from '../../src/presentation/aim-route';
import { LeadsOn } from '../../src/presentation/leads-on';
import { CompanyRecall } from '../../src/presentation/company-recall';
import { GlanceLines } from '../../src/presentation/glance-lines';
import { SceneModel } from '../../src/presentation/scene';
import { Perception } from '../../src/presentation/perception';
import { Affordances } from '../../src/presentation/affordances';
import { Spent } from '../../src/presentation/spent';
import { LedUnchosen } from '../../src/presentation/led-unchosen';
import { LedAgain } from '../../src/presentation/led-again';
import { Stranded } from '../../src/presentation/stranded';
import { DoableJourneys } from '../../src/presentation/doable-journeys';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import { Promotion } from '../../src/presentation/promotion';
import { Offers } from '../../src/presentation/offer';
import { Grounds } from '../../src/presentation/grounds';
import { Threshold } from '../../src/presentation/threshold';
import { Charge } from '../../src/presentation/charge';
import { KnownWays } from '../../src/presentation/known-ways';
import { Itineraries } from '../../src/presentation/itinerary';
import { Headings } from '../../src/presentation/headings';
import { Undertakings } from '../../src/presentation/undertakings';
import { Companions } from '../../src/process';
import { SiteOutsides } from '../../src/presentation/site-outsides';
import { ArrivalAttention } from '../../src/presentation/arrival-attention';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { CompanyLight } from '../../src/presentation/company-light';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Outmatched } from '../../src/presentation/outmatched';
import { PlayerView } from '../../src/presentation/player-view';
import { AttentionReads } from '../../src/presentation/attention-reads';
import { AimLeading } from '../../src/presentation/aim-lead';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { FirstHour } from '../../test/support/first-hour';
import { JourneyLedger, type Charge as Charged, type Timed } from './journey-ledger';

type Fn = (...a: unknown[]) => unknown;
export class GlanceParts {
  // Each method timed, charged to itself by its class's name.
  static readonly timed: [object, string, ...string[]][] = [
    [Glance, 'Glance', 'after', 'need', 'aim'],
    [GlanceReading, 'GlanceReading', 'of', 'aims', 'about', 'offered', 'seen', 'needs', 'signs', 'done', 'commands'],
    [AimPlaces, 'AimPlaces', 'of', 'holding', 'inside', 'whereabouts', 'named', 'addressed', 'saidHere'],
    [WaysLed, 'WaysLed', 'of', 'toward', 'inward', 'sought', 'leading', 'aimed', 'outOf', 'going'],
    [CompanyLight, 'CompanyLight', 'of'], [AimLeading, 'AimLeading', 'of'],
    [DangerSense, 'DangerSense', 'reckon', 'there', 'beyond', 'advance', 'of', 'step', 'near'],
    [Outmatched, 'Outmatched', 'band', 'outmatches', 'ahead', 'reading', 'culmination', 'help', 'helper'],
    [PlayerView, 'PlayerView', 'frameRows', 'some', 'only', 'choices'],
    [AttentionReads, 'AttentionReads', 'schemas', 'signs'],
    [ArrivalAttention, 'ArrivalAttention', 'indexed', 'whole', 'some', 'threats', 'asked', 'aimed', 'payoff', 'joins',
      'unlooked'],
    [AimLeads, 'AimLeads', 'within', 'advances', 'occupied', 'sellers', 'spent'],
    [AimRoute, 'AimRoute', 'join', 'door', 'routed', 'outward', 'holding', 'onward'],
    [LeadsOn, 'LeadsOn', 'of'], [CompanyRecall, 'CompanyRecall', 'placed', 'of', 'whereabouts'],
    [GlanceLines, 'GlanceLines', 'of'], [SceneModel, 'SceneModel', 'build'], [Perception, 'Perception', 'sensed'],
    [Affordances, 'Affordances', 'of'], [Spent, 'Spent', 'mark'], [LedUnchosen, 'LedUnchosen', 'hold'],
    [LedAgain, 'LedAgain', 'hold'], [Stranded, 'Stranded', 'hold'], [DoableJourneys, 'DoableJourneys', 'drawn'],
    [AimContinuity, 'AimContinuity', 'of', 'townward'], [Promotion, 'Promotion', 'pick', 'ways', 'lenses'],
    [Offers, 'Offers', 'scene'], [Grounds, 'Grounds', 'apply'], [Threshold, 'Threshold', 'leaving', 'barred', 'leads'],
    [Charge, 'Charge', 'acts'], [KnownWays, 'KnownWays', 'first'], [Itineraries, 'Itineraries', 'enclosed', 'plan', 'drawnJourneys', 'destinations', 'roads'],
    [Headings, 'Headings', 'toward'], [Undertakings, 'Undertakings', 'serving', 'heldFor', 'bears'],
    [Companions, 'Companions', 'possible'], [SiteOutsides, 'SiteOutsides', 'of'],
    [ArrivalAttention, 'ArrivalAttention', 'asks'], [PlayerFrame, 'PlayerFrame', 'of']];
  static wraps(): Timed[] {
    return this.timed.flatMap(([on, name, ...methods]) => methods
      .filter(m => typeof (on as Record<string, unknown>)[m] === 'function')
      .map(method => ({ on, method, part: `${name}.${method}` })));
  }
  readonly glances: { ms: number; charges: Map<string, Charged> }[] = [];
  readonly ledger = new JourneyLedger();
  async walk(oubliette = false): Promise<void> {
    const { journey } = oubliette ? { journey: undefined } : await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    this.ledger.wrap(GlanceParts.wraps());
    const g = Glance as unknown as Record<'of', Fn>, of = g.of.bind(Glance);
    g.of = this.glance.bind(this, of);
    try {
      if (journey) {
        const r = new Runner(journey.session);
        for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); r.idle(); }
      } else { await FirstHour.made('warrior', 'oubliette'); }
    } finally { g.of = of; this.ledger.unwrap(); }
  }
  private glance(of: Fn, ...a: unknown[]): unknown {
    const t = performance.now(); this.ledger.begin();
    try { return of(...a); } finally { this.glances.push({ ms: performance.now() - t, charges: this.ledger.end() }); }
  }
  report(all: boolean): string[] {
    const n = this.glances.length, sorted = this.glances.map(g => g.ms).sort((a, b) => a - b);
    const parts = new Map<string, { ms: number; calls: number; whole: number }>();
    for (const c of this.glances.flatMap(g => [...g.charges.values()])) {
      const p = parts.get(c.part) ?? { ms: 0, calls: 0, whole: 0 };
      p.ms += c.ms; p.calls += c.calls; p.whole += c.whole; parts.set(c.part, p);
    }
    const whole = sorted.reduce((s, ms) => s + ms, 0);
    return [`${n} glances: median ${sorted[Math.floor((n - 1) / 2)]?.toFixed(2)} ms, mean ${(whole / n).toFixed(2)} ms`,
      '', '| Part | its own, ms a glance | share | with what it calls | calls a glance |', '|---|---|---|---|---|',
      ...[...parts].sort((a, b) => b[1].ms - a[1].ms).filter(([, p]) => all || p.ms / whole >= 0.01)
        .map(([name, p]) => `| ${name} | ${(p.ms / n).toFixed(2)} | ${Math.round(100 * p.ms / whole)}% | `
          + `${(p.whole / n).toFixed(2)} | ${(p.calls / n).toFixed(1)} |`)];
  }
}
if (import.meta.main) {
  const parts = new GlanceParts(); await parts.walk(process.argv.includes('--oubliette'));
  console.log(parts.report(process.argv.includes('--all')).join('\n'));
}
