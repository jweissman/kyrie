#!/usr/bin/env bun
// The journey's cost measured apart (OR-8443; the owner, 13 December: "distinguish player-facing latency from the
// computational economy of the underlying simulation"). OR-8432's leg (Travel.step whole, as the quality gate times
// it) is a composite; here it is taken apart into the five the owner named, each method's own time alone (see
// JourneyLedger), what no named method takes the leg's glue:
//   1. the move and its transaction: the act grounded, the company departed and arrived, the act's changes, the
//      checkpoint a command keeps and every world committed;
//   2. the rules it wakes (CampaignTick.rules);
//   3. scheduling and interruption: the way planned, whether the journey stops, what interrupts a watch;
//   4. other world processes: the people's plans, a watch begun and settled, what the world turns on the company,
//      progress and outcomes, the country beyond drawn;
//   5. derived reads and the player-facing: the creature facts projected, the way's rows, what is perceived, the
//      receipt's consequences, the telling.
// Then, apart from the leg (JourneyElementary): the elementary move against the warm world, in microseconds; the
// company advanced headless, by the campaign alone; the move against the world's size; many independent journey
// commitments advanced at once.
//   bun scripts/performance/journey-parts.ts [--methods]
import '../../src/boot/preload';
import { LegBars, Ways } from '../../src/process';
import { Costs } from '../../src/costs';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { Travel } from '../../src/session/travel';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { Campaign } from '../../src/campaign/campaign';
import { Journey } from '../../src/campaign/journey';
import { Interruption } from '../../src/campaign/interruption';
import { Engagement } from '../../src/campaign/engagement';
import { ActionTime } from '../../src/time/action-time';
import { Consequences } from '../../src/campaign/consequences';
import { Arrivals } from '../../src/campaign/arrivals';
import { ActConsequences } from '../../src/campaign/act-consequences';
import { Aftermath } from '../../src/campaign/aftermath';
import { Perceptions } from '../../src/campaign/perceptions';
import { HostTransitions } from '../../src/campaign/host-transitions';
import { Crossing } from '../../src/campaign/crossing';
import { Projection } from '../../src/campaign/projection';
import { Itineraries } from '../../src/presentation/itinerary';
import { JourneyLaid } from '../../src/presentation/journey-laid';
import { Overland } from '../../src/presentation/overland';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Guards, ActionParts } from 'kyr-lang';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { JourneyLedger, type Charge, type Timed } from './journey-ledger';
import { JourneyElementary } from './journey-elementary';

type Fn = (...a: unknown[]) => unknown;
type Legs = { ms: number; charges: Map<string, Charge> }[];
export class JourneyParts {
  static readonly parts = ['1. the move and its transaction', '2. the rules it wakes', '3. scheduling and interruption',
    '4. other world processes', '5. derived reads and the player-facing'] as const;
  private static on(on: object, part: number, ...methods: string[]): Timed[] {
    return methods.map(method => ({ on, method, part: this.parts[part - 1]! }));
  }
  // Costs' stages: the country beyond drawn is the world's (realised where the company comes), the telling the
  // player's.
  private static stage(a: unknown[]): string {
    return a[0] === 'expand' ? JourneyParts.parts[3] : a[0] === 'tell' ? JourneyParts.parts[4] : JourneyLedger.glue;
  }
  static readonly timed: Timed[] = [
    ...this.on(Campaign.prototype, 1, 'action', 'checkpoint', 'apply', 'commit'),
    ...this.on(Journey, 1, 'of', 'depart', 'arrive', 'landed'),
    ...this.on(Guards, 1, 'settled'), ...this.on(HostTransitions, 1, 'apply'), ...this.on(Crossing, 1, 'kept'),
    ...this.on(CampaignTick, 2, 'rules'),
    ...this.on(Itineraries, 3, 'plan'), ...this.on(Overland, 3, 'found'), ...this.on(JourneyLaid, 3, 'of'),
    ...this.on(Travel, 3, 'interrupted', 'condition'), ...this.on(LegBars, 3, 'of'), ...this.on(Ways, 3, 'single'),
    ...this.on(Interruption, 3, 'begin', 'check', 'told', 'breaks'),
    ...this.on(Engagement, 3, 'foe', 'halt', 'announced'),
    ...this.on(Journey, 3, 'open'), ...this.on(ActionTime, 3, 'of', 'minutes'),
    ...this.on(CampaignTick, 4, 'npcs'),
    ...this.on(Campaign.prototype, 4, 'advanceWatch', 'settleWatch', 'resolutions', 'updateOutcome', 'settle'),
    ...this.on(Consequences, 4, 'strike', 'hand', 'restore', 'slay'), ...this.on(Arrivals, 4, 'tell', 'present'),
    ...this.on(Projection.prototype, 5, 'refresh'), ...this.on(PlayerFrame, 5, 'only'),
    ...this.on(Travel, 5, 'attention', 'brought'), ...this.on(ActConsequences, 5, 'done', 'perceived'),
    ...this.on(CampaignTick, 5, 'diff'), ...this.on(Aftermath, 5, 'record'), ...this.on(ActionParts, 5, 'told'),
    ...this.on(Perceptions, 5, 'settle'),
    { on: Costs, method: 'time', part: JourneyLedger.glue, by: this.stage },
    { on: Costs, method: 'timed', part: JourneyLedger.glue, by: this.stage }];
  readonly legs: Legs = [];
  readonly ways: { passage: string; from: string; to: string }[] = [];
  readonly ledger = new JourneyLedger();
  async walk(): Promise<Campaign> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    this.ledger.wrap(JourneyParts.timed);
    const t = Travel as unknown as Record<'step', Fn>, step = t.step.bind(Travel);
    t.step = this.step.bind(this, step);
    const r = new Runner(journey.session);
    for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); r.idle(); }
    t.step = step;
    return journey.session.campaign;
  }
  private async step(step: Fn, ...a: unknown[]): Promise<unknown> {
    const { passage, from, to } = a[1] as { passage: string; from: string; to: string };
    this.ways.push({ passage, from, to });
    const began = performance.now(); this.ledger.begin();
    try { return await step(...a); } finally {
      const charges = this.ledger.end(); this.legs.push({ ms: performance.now() - began, charges });
    }
  }
  // Each part's mean a leg and its share, over every leg and over the middle half; with methods, each method's.
  static report(legs: Legs, methods: boolean): string[] {
    const sorted = [...legs].sort((a, b) => a.ms - b.ms), n = legs.length;
    const middle = sorted.slice(Math.floor(n / 4), Math.ceil(n * 3 / 4));
    const lines = [`${n} legs: median ${this.at(sorted, 0.5).toFixed(2)} ms, p95 ${this.at(sorted, 0.95).toFixed(2)} `
      + 'ms', '', '| Part | a leg, all legs | a leg, the middle half |', '|---|---|---|'];
    for (const part of [...this.parts, JourneyLedger.glue]) {
      lines.push(`| ${part} | ${this.cell(legs, part)} | ${this.cell(middle, part)} |`);
      if (methods) { lines.push(...this.methods(legs, part)); }
    }
    return lines;
  }
  private static methods(legs: Legs, part: string): string[] {
    const names = [...new Set(legs.flatMap(l => this.of(l, part).map(c => c.name)))];
    return names.sort((x, y) => this.sum(legs, part, y) - this.sum(legs, part, x)).map(name => {
      const calls = legs.reduce((s, l) => s + this.of(l, part, name).reduce((k, c) => k + c.calls, 0), 0);
      return `| &nbsp;&nbsp;${name} (${(calls / legs.length).toFixed(1)} calls a leg) | ${this.cell(legs, part, name)} `
        + '| |';
    });
  }
  // A leg's charges to a part (and to one method of it).
  static of(leg: Legs[number], part: string, name?: string): Charge[] {
    return [...leg.charges.values()].filter(c => c.part === part && (name === undefined || c.name === name));
  }
  private static at(sorted: Legs, q: number): number { return sorted[Math.floor(q * (sorted.length - 1))]?.ms ?? 0; }
  static sum(set: Legs, part: string, name?: string): number {
    return set.reduce((s, l) => s + this.of(l, part, name).reduce((k, c) => k + c.ms, 0), 0);
  }
  private static cell(set: Legs, part: string, name?: string): string {
    const total = set.reduce((s, l) => s + l.ms, 0), ms = this.sum(set, part, name);
    return `${(ms / set.length).toFixed(2)} ms (${Math.round(100 * ms / total)}%)`;
  }
}
if (import.meta.main) {
  const parts = new JourneyParts(), campaign = await parts.walk(), methods = process.argv.includes('--methods');
  console.log(['## The golden walk\'s legs, by part', '', ...JourneyParts.report(parts.legs, methods)].join('\n'));
  const elementary = new JourneyElementary(campaign, parts.ledger, JourneyParts.report.bind(JourneyParts), parts.ways);
  console.log(['', ...await elementary.all()].join('\n'));
}
