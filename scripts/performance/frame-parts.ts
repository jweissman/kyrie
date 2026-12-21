#!/usr/bin/env bun
import { PassageModel } from '../../src/presentation/passage-model';
import { Passages } from '../../src/presentation/passages';
import { ScreenBeside } from '../../src/ui/screen-beside';
import { ChartModel } from '../../src/presentation/chart-model';
import { TalkWeight } from '../../src/presentation/talk-weight';
import { Undertakings } from '../../src/presentation/undertakings';
import { BondsShown } from '../../src/presentation/bonds-shown';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import { PlayTool } from '../../src/cli/play-tool';
import { LastReading } from '../last-reading';
import { Runner } from '../../src/cli/runner';
import { Agency } from '../../src/campaign/agency';
import { DangerSense } from '../../src/presentation/danger-sense';
import { FightHelp } from '../../src/presentation/fight-help';
import { Glance } from '../../src/presentation/glance';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { PlayerRevision } from '../../src/presentation/player-revision';
import { PlayerView } from '../../src/presentation/player-view';
import { ChoiceGrouping } from '../../src/ui/choice-grouping';
import { Itineraries } from '../../src/presentation/itinerary';
import { KeptParts } from '../../src/presentation/kept-parts';
import { Quarters } from '../../src/presentation/quarters';
import { ScreenModel } from '../../src/ui/screen-model';
import { ScreenPrices } from '../../src/ui/screen-prices';
import { Services } from '../../src/presentation/services';
import { TownPlan } from '../../src/ui/town-plan';
import { Withheld } from '../../src/ui/withheld';
import { KeptReading, World } from 'kyr-lang';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';

type Timing = { ms: number; calls: number };
type Method = (...args: unknown[]) => unknown;
const parts = ['screen', 'playerFrame', 'choiceRows', 'frameRows', 'keptParts', 'glanceRouting', 'fightHelp', 'dangerSense',
  'dangerSimulation', 'observe', 'withheld', 'choiceGrouping', 'townPlan', 'services', 'quarters', 'itineraries',
  'fees', 'prices', 'agency', 'revisionCheck', 'perceive', 'keptHolds', 'keptReads', 'worldAgrees'];
export class FrameParts {
  private static readonly samples = new Map(parts.map(name => [name, [] as Timing[]]));
  private static current = new Map<string, Timing>();
  private static measure(owner: object, method: string, part: string) {
    const methods = owner as Record<string, Method>, original = methods[method]!;
    methods[method] = new Proxy(original, { apply: FrameParts.apply.bind(FrameParts, part) });
  }
  private static apply(part: string, target: Method, receiver: unknown, args: unknown[]): unknown {
    const timing = this.current.get(part) ?? { ms: 0, calls: 0 };
    timing.calls++; this.current.set(part, timing);
    const start = performance.now();
    try { return target.apply(receiver, args); } finally { timing.ms += performance.now() - start; }
  }
  private static quantile(values: number[], q: number): number {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.floor(q * (sorted.length - 1))] ?? 0;
  }
  // Each part's median and p95 a turn, kept beside the script (LastReading), for the stats page.
  static keep(): void {
    LastReading.keep(import.meta.path, 'The screen\'s parts over the golden walk, inclusive and nested (ms a turn, '
      + 'median and p95): bun scripts/performance/frame-parts.ts', { turns: this.samples.get('screen')!.length,
      parts: Object.fromEntries(parts.map(n => [n, { p50: this.at(n, 0.5), p95: this.at(n, 0.95) }])) });
  }
  private static at(part: string, q: number): number {
    return Math.round(10 * this.quantile(this.samples.get(part)!.map(x => x.ms), q)) / 10;
  }
  static instrument() {
    this.measure(ChartModel.prototype, 'graphed', 'chart.graphed');
    this.measure(ChartModel.prototype, 'kind', 'chart.kind');
    this.measure(ChartModel.prototype, 'toldWays', 'chart.toldWays');
    this.measure(ChartModel.prototype, 'across', 'chart.across');
    this.measure(ChartModel.prototype, 'joined', 'chart.joined');
    this.measure(ChartModel.prototype, 'region', 'chart.region');
    this.measure(ChartModel.prototype, 'glossed', 'chart.glossed');
    this.measure(ChartModel.prototype, 'standing', 'chart.standing');
    this.measure(ChartModel.prototype, 'marked', 'chart.marked');
    this.measure(ChartModel.prototype, 'ways', 'chart.ways');
    this.measure(ChartModel.prototype, 'regional', 'chart.regional');
    this.measure(PassageModel.prototype, 'ways', 'passage.ways');
    this.measure(PassageModel.prototype, 'way', 'passage.way');
    this.measure(PassageModel.prototype, 'lasted', 'passage.lasted');
    this.measure(PassageModel.prototype, 'named', 'passage.named');
    this.measure(Passages.prototype, 'path', 'Passages.path');
    this.measure(Passages.prototype, 'exits', 'Passages.exits');
    this.measure(ScreenBeside, 'of', 'ScreenBeside.of');
    this.measure(ChartModel, 'kept', 'ChartModel.kept');
    this.measure(TalkWeight, 'shown', 'TalkWeight.shown');
    this.measure(Undertakings, 'shown', 'Undertakings.shown');
    this.measure(BondsShown, 'shown', 'BondsShown.shown');
    this.measure(CharacterSheets, 'recruit', 'CharacterSheets.recruit');
    this.measure(ScreenModel, 'scene', 'screen.scene');
    this.measure(ScreenModel, 'party', 'screen.party');
    this.measure(ScreenModel, 'items', 'screen.items');
    this.measure(ScreenModel, 'knowledge', 'screen.knowledge');
    this.measure(ScreenModel, 'companions', 'screen.companions');
    this.measure(ScreenModel, 'target', 'screen.target');
    this.measure(ScreenModel, 'expedition', 'screen.expedition');
    this.measure(ScreenModel, 'passageOf', 'screen.passageOf');
    this.measure(ScreenModel, 'built', 'screen');
    this.measure(PlayerFrame, 'of', 'playerFrame');
    this.measure(PlayerView, 'choices', 'choiceRows');
    this.measure(PlayerView, 'frameRows', 'frameRows');
    this.measure(PlayerView, 'observe', 'observe');
    this.measure(PlayerRevision, 'of', 'revisionCheck');
    this.measure(PlayerView, 'perceive', 'perceive');
    this.measure(KeptReading, 'holds', 'keptHolds');
    this.measure(KeptReading, 'read', 'keptReads');
    this.measure(World.prototype, 'agrees', 'worldAgrees');
    this.measure(KeptParts, 'of', 'keptParts');
    this.measure(KeptParts, 'named', 'keptParts');
    this.measure(Glance, 'reading', 'glanceRouting');
    this.measure(FightHelp, 'reckoning', 'fightHelp');
    this.measure(DangerSense, 'reckon', 'dangerSense');
    this.measure(DangerSense, 'play', 'dangerSimulation');
    this.measure(Withheld, 'rows', 'withheld');
    this.measure(ChoiceGrouping, 'group', 'choiceGrouping');
    this.measure(TownPlan, 'of', 'townPlan');
    this.measure(Services, 'of', 'services');
    this.measure(Quarters, 'shown', 'quarters');
    this.measure(Itineraries, 'shown', 'itineraries');
    this.measure(ScreenPrices, 'fees', 'fees');
    this.measure(ScreenPrices, 'items', 'prices');
    this.measure(Agency, 'explain', 'agency');
  }
  static begin() { this.current.clear(); }
  static parts() {
    return Object.fromEntries([...this.current].map(([name,t])=>[name,[Math.round(t.ms*10)/10,t.calls]]));
  }
  static async run() {
    this.instrument();
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const runner = new Runner(journey.session);
    runner.said();
    for (const line of GoldenWalk.lines()) {
      this.current = new Map();
      await AsMeant.ask(runner, line);
      for (const name of parts) { this.samples.get(name)!.push(this.current.get(name) ?? { ms: 0, calls: 0 }); }
    }
    this.keep();
    console.log(`Golden walk, ${this.samples.get('screen')!.length} turns; timings are inclusive and nested.`);
    console.log('| Part | p50 ms/turn | p95 ms/turn | Total calls | Turns called |');
    console.log('|---|---:|---:|---:|---:|');
    for (const name of parts) {
      const readings = this.samples.get(name)!;
      console.log(`| ${name} | ${this.quantile(readings.map(x => x.ms), 0.5).toFixed(1)} | `
        + `${this.quantile(readings.map(x => x.ms), 0.95).toFixed(1)} | `
        + `${readings.reduce((n, x) => n + x.calls, 0)} | ${readings.filter(x => x.calls).length} |`);
    }
  }
}

if (import.meta.main) { await FrameParts.run(); }