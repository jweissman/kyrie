#!/usr/bin/env bun
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import { StockOpenings } from '../../src/world/stock-openings';
import { GoldenWalk } from '../../test/support/golden-walk';
import { HonestPlayer } from '../../test/support/honest-player';
import { LastReading } from '../last-reading';
import { GlanceParts } from './glance-parts';
import { JourneyLedger, type Charge, type Timed } from './journey-ledger';
import { PlayerView } from '../../src/presentation/player-view';
import { PlayerRevision } from '../../src/presentation/player-revision';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Withheld } from '../../src/ui/withheld';
import { ChoiceGrouping } from '../../src/ui/choice-grouping';
import { ScreenBeside } from '../../src/ui/screen-beside';
import { Itineraries } from '../../src/presentation/itinerary';
import { ChartModel } from '../../src/presentation/chart-model';
import { DangerSense } from '../../src/presentation/danger-sense';
import { FightHelp } from '../../src/presentation/fight-help';
import { Engaged } from '../../src/presentation/engaged';
import { KeptReading } from 'kyr-lang';

type Method = (...args: unknown[]) => unknown;
// The frame's cost a step of the honest player (test/no-lead-round's walk, one seed): ScreenModel.build and
// Narrator.leaf, outermost calls only, the frame's CPU time (user, all threads: steadier than its span on a loaded
// machine) and the step whole, each as its median and p95 a step (OR-9743's stopping bar).
// LEDGER=1 takes each step apart by the methods it calls, each its own time alone (JourneyLedger, as glance-parts).
//   [LEDGER=1] bun scripts/performance/lead-steps.ts [seed] [steps]
class LeadSteps {
  static readonly frame: [object, string, ...string[]][] = [
    [ScreenModel, 'ScreenModel', 'built', 'scene', 'items', 'party', 'companions', 'knowledge', 'formations',
      'passageOf', 'expedition', 'target'],
    [Narrator, 'Narrator', 'leaf', 'told', 'leafed'],
    [PlayerView, 'PlayerView', 'observe', 'perceive', 'present', 'chronicle', 'labels', 'spatial', 'members'],
    [PlayerRevision, 'PlayerRevision', 'of'], [PlayerFrame, 'PlayerFrame', 'keptRows'],
    [Withheld, 'Withheld', 'rows'], [ChoiceGrouping, 'ChoiceGrouping', 'group', 'withheld', 'place'],
    [ScreenBeside, 'ScreenBeside', 'of', 'plan'], [Itineraries, 'Itineraries', 'shown', 'charted', 'route', 'reaching'],
    [ChartModel, 'ChartModel', 'kept'], [DangerSense, 'DangerSense', 'fought', 'kept'],
    [FightHelp, 'FightHelp', 'reckoning', 'on'], [Engaged, 'Engaged', 'screen', 'tabled'],
    [KeptReading, 'KeptReading', 'holds']];
  private static readonly ledger = new JourneyLedger();
  private static readonly charges = new Map<string, Charge>();
  private static depth = 0;
  private static step = new Map<string, number>();
  private static measure(owner: object, method: string, part: string): void {
    const methods = owner as Record<string, Method>, original = methods[method]!;
    methods[method] = new Proxy(original, { apply: this.timed.bind(this, part) });
  }
  // A call timed where it is the outermost of those measured, its span and its CPU time added to the step's.
  private static timed(part: string, target: Method, receiver: unknown, args: unknown[]): unknown {
    if (this.depth) { return target.apply(receiver, args); }
    this.depth++;
    const start = performance.now(), cpu = process.cpuUsage();
    try { return target.apply(receiver, args); } finally {
      this.depth--;
      this.step.set(part, (this.step.get(part) ?? 0) + performance.now() - start);
      this.step.set('cpu', (this.step.get('cpu') ?? 0) + process.cpuUsage(cpu).user / 1000);
    }
  }
  private static at(values: number[], q: number): number {
    const sorted = [...values].sort((a, b) => a - b);
    return Math.round(10 * (sorted[Math.floor(q * (sorted.length - 1))] ?? 0)) / 10;
  }
  static async run(seed: string, steps: number): Promise<void> {
    this.measure(ScreenModel, 'build', 'build');
    this.measure(Narrator, 'leaf', 'leaf');
    const opening = seed === 'iscoed' ? GoldenWalk.opening : StockOpenings.none;
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna',
      '--opening', opening]));
    const s = journey.session, h = new HonestPlayer(s), samples: Record<string, number>[] = [];
    const ledger = !!process.env.LEDGER;
    if (ledger) {
      const timed: Timed[] = this.frame.flatMap(([on, name, ...methods]) => methods
        .filter(m => typeof (on as Record<string, unknown>)[m] === 'function')
        .map(method => ({ on, method, part: `${name}.${method}` })));
      this.ledger.wrap([...GlanceParts.wraps().filter(t => !timed.some(u => u.on === t.on && u.method === t.method)),
        ...timed]);
    }
    for (let i = 0; i < steps && s.campaign.running; i++) {
      this.step = new Map();
      const start = performance.now();
      let more = false;
      if (ledger) { this.ledger.begin(); }
      try { more = await h.step(); } catch { more = false; }
      if (ledger) { this.tally(this.ledger.end()); }
      const build = this.step.get('build') ?? 0, leaf = this.step.get('leaf') ?? 0;
      samples.push({ build, leaf, frame: build + leaf, cpu: this.step.get('cpu') ?? 0, step: performance.now() - start });
      if (!more) { break; }
    }
    const reading = Object.fromEntries(['build', 'leaf', 'frame', 'cpu', 'step'].map(k => [k,
      { p50: this.at(samples.map(x => x[k]!), 0.5), p95: this.at(samples.map(x => x[k]!), 0.95),
        mean: Math.round(10 * samples.reduce((n, x) => n + x[k]!, 0) / samples.length) / 10 }]));
    LastReading.keep(import.meta.path, `The honest player's steps on ${seed} (test/no-lead-round): the frame `
      + '(ScreenModel.build + Narrator.leaf, outermost) and the step, ms: bun scripts/performance/lead-steps.ts',
    { seed, steps: samples.length, ...reading });
    console.log(`${seed}, ${samples.length} steps`);
    console.log('| Part | p50 ms/step | p95 ms/step | mean ms/step |');
    console.log('|---|---:|---:|---:|');
    for (const [k, v] of Object.entries(reading)) { console.log(`| ${k} | ${v.p50} | ${v.p95} | ${v.mean} |`); }
    if (ledger) { this.ledgered(samples.length); }
  }
  private static tally(charges: Map<string, Charge>): void {
    for (const c of charges.values()) {
      const t = this.charges.get(c.part) ?? { ...c, ms: 0, calls: 0, whole: 0 };
      t.ms += c.ms; t.calls += c.calls; t.whole += c.whole; this.charges.set(c.part, t);
    }
  }
  private static ledgered(n: number): void {
    console.log('', '| Part | own ms a step | with what it calls | calls a step |', '|---|---:|---:|---:|');
    for (const c of [...this.charges.values()].sort((a, b) => b.ms - a.ms).slice(0, 45)) {
      console.log(`| ${c.part} | ${(c.ms / n).toFixed(2)} | ${(c.whole / n).toFixed(2)} | ${(c.calls / n).toFixed(1)} |`);
    }
  }
}

if (import.meta.main) { await LeadSteps.run(process.argv[2] ?? 'a1', Number(process.argv[3] ?? 100)); }
