#!/usr/bin/env bun
// A journey leg by layer (OR-4881): the warrior's golden walk played as the quality gate plays it (the leg is
// Travel.step whole, as scripts/quality/walk-timings.ts times it), each leg timed whole and by the layers it crosses:
// the watches simulated, and within them the world's rules woken, solved and fired, the people's plans and each watch's
// bookkeeping; the creature facts projected again; the way's rows and the fights' grounded; the attention where the leg
// comes (and the whole frame asked of it); the country beyond drawn; what is told. What no layer names is the
// session's. The leg's median and p95, each layer's share of every leg together and of the median legs (the middle
// half), and every leg's own line.
//   bun scripts/performance/leg-profile.ts [--legs]
// Under `bun --cpu-prof` the windows of the legs can be written (--windows=<file>, from the run's own clock, a spin
// named legProfileMarker at its start to set the profile's against), so that its samples are read for the legs alone.
import '../../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { Costs } from '../../src/costs';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { Travel } from '../../src/session/travel';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { WatchLoop } from '../../src/campaign/watch-loop';
import { Projection } from '../../src/campaign/projection';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { ArrivalAttention } from '../../src/presentation/arrival-attention';
import { Campaign } from '../../src/campaign/campaign';
import { AimLeads } from '../../src/presentation/aim-leads';
import { Owed } from '../../src/narrative/owed';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';

type Fn = (...a: unknown[]) => unknown;
// A layer: what is timed (an object's method), and what it is called.
interface Layer { on: Record<string, unknown>; method: string; name: string }
interface Leg { ms: number; from: number; to: number; parts: Map<string, number> }

export class LegProfile {
  static readonly layers: Layer[] = [
    { on: WatchLoop as never, method: 'pass', name: 'the watches simulated' },
    { on: CampaignTick as never, method: 'rules', name: '  the rules woken, solved and fired' },
    { on: CampaignTick as never, method: 'npcs', name: '  the people\'s plans' },
    { on: Campaign.prototype as never, method: 'advanceWatch', name: '  a watch begun (the clock, conditions)' },
    { on: Campaign.prototype as never, method: 'settleWatch', name: '  a watch settled (progress, outcomes)' },
    // Within the watches and the country drawn, wherever it is asked.
    { on: Projection.prototype as never, method: 'refresh', name: '  the creature facts projected (in either)' },
    { on: PlayerFrame as never, method: 'only', name: 'the way\'s rows and the fights\' grounded' },
    { on: Travel as never, method: 'attention', name: 'the attention where it comes' },
    { on: ArrivalAttention as never, method: 'asks', name: '  the whole frame asked of it' },
    { on: AimLeads as never, method: 'advances', name: '  the aim followed\'s acts here' },
    { on: Owed as never, method: 'of', name: '  who has something for the company (in the telling)' }];
  static readonly stages = [['expand', 'the country beyond drawn'], ['tell', 'what the company is told']] as const;
  private readonly legs: Leg[] = [];
  private current?: Map<string, number>;
  private readonly depth = new Map<string, number>();
  private readonly began = performance.now();
  // A spin of a known length, by a function of its own name, that a CPU profile's clock is set against.
  static legProfileMarker(ms: number): number {
    const t = performance.now(); let n = 0;
    while (performance.now() - t < ms) { n++; }
    return n;
  }
  async run(): Promise<Leg[]> {
    LegProfile.legProfileMarker(30);
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    for (const layer of LegProfile.layers) { this.wrap(layer); }
    const t = Travel as unknown as Record<'step', Fn>, step = t.step.bind(Travel);
    t.step = this.step.bind(this, step);
    const r = new Runner(journey.session);
    for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); r.idle(); }
    return this.legs;
  }
  private async step(step: Fn, ...a: unknown[]): Promise<unknown> {
    const mark = Costs.mark(), from = performance.now(), parts = new Map<string, number>();
    this.current = parts;
    try { return await step(...a); } finally {
      const to = performance.now(), stages = Costs.since(mark);
      for (const [stage, name] of LegProfile.stages) { parts.set(name, stages[stage]?.ms ?? 0); }
      this.legs.push({ ms: to - from, from: from - this.began, to: to - this.began, parts });
      this.current = undefined;
    }
  }
  // A layer timed where a leg is being taken, once however deep it is entered again.
  private wrap(layer: Layer): void {
    layer.on[layer.method] = new Proxy(layer.on[layer.method] as Fn,
      { apply: this.applied.bind(this, layer.name) });
  }
  private applied(name: string, f: Fn, self: unknown, a: unknown[]): unknown { return this.within(name, f, a, self); }
  private within(name: string, f: Fn, a: unknown[], self: unknown): unknown {
    const parts = this.current, inside = this.depth.get(name) ?? 0;
    if (!parts || inside) { return Reflect.apply(f, self, a); }
    this.depth.set(name, inside + 1);
    const t = performance.now();
    try {
      const out = Reflect.apply(f, self, a);
      if (out instanceof Promise) { return out.finally(this.done.bind(this, name, inside, parts, t)); }
      this.done(name, inside, parts, t);
      return out;
    } catch (e) { this.done(name, inside, parts, t); throw e; }
  }
  private done(name: string, inside: number, parts: Map<string, number>, t: number): void {
    this.depth.set(name, inside);
    parts.set(name, (parts.get(name) ?? 0) + performance.now() - t);
  }
  static report(legs: Leg[], each: boolean): string[] {
    const sorted = [...legs].sort((a, b) => a.ms - b.ms);
    const middle = sorted.slice(Math.floor(sorted.length / 4), Math.ceil(sorted.length * 3 / 4));
    const names = [...this.layers.map(l => l.name), ...this.stages.map(([, n]) => n)];
    const lines = [`${legs.length} legs: median ${this.at(sorted, 0.5).toFixed(1)} ms, p95 `
      + `${this.at(sorted, 0.95).toFixed(1)} ms; the middle half ${middle.length} legs, `
      + `${(this.total(middle) / middle.length).toFixed(1)} ms each`, '',
    '| Layer | a leg, all legs | a leg, the middle half |', '|---|---|---|',
    ...names.map(n => `| ${n.startsWith('  ') ? '&nbsp;&nbsp;' : ''}${n.trim()} | ${this.cell(legs, n)} | `
      + `${this.cell(middle, n)} |`),
    `| the session (no layer named) | ${this.session(legs, names).toFixed(1)} ms | `
      + `${this.session(middle, names).toFixed(1)} ms |`];
    if (each) {
      lines.push('', ...legs.map(l => `${l.ms.toFixed(1).padStart(7)}  ${[...l.parts].filter(([, ms]) => ms >= 0.5)
        .map(([n, ms]) => `${n.trim()} ${ms.toFixed(1)}`).join(', ')}`));
    }
    return lines;
  }
  private static at(sorted: Leg[], q: number): number { return sorted[Math.floor(q * (sorted.length - 1))]?.ms ?? 0; }
  private static share(set: Leg[], name: string): number {
    return set.reduce((s, l) => s + (l.parts.get(name) ?? 0), 0);
  }
  private static total(set: Leg[]): number { return set.reduce((s, l) => s + l.ms, 0); }
  private static cell(set: Leg[], name: string): string {
    return `${(this.share(set, name) / set.length).toFixed(1)} ms `
      + `(${Math.round(100 * this.share(set, name) / this.total(set))}%)`;
  }
  // What no outermost layer names, a leg.
  private static session(set: Leg[], names: string[]): number {
    return (this.total(set) - names.filter(n => !n.startsWith('  ')).reduce((s, n) => s + this.share(set, n), 0))
      / set.length;
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2), windows = args.find(a => a.startsWith('--windows='))?.slice(10);
  const legs = await new LegProfile().run();
  console.log(LegProfile.report(legs, args.includes('--legs')).join('\n'));
  if (windows) { writeFileSync(windows, JSON.stringify(legs.map(l => [l.from, l.to]))); }
}
