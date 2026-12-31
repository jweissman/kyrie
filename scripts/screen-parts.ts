#!/usr/bin/env bun
// What each part of the turn's presentation costs (OR-1362), over the golden walk's turns that set out on no journey
// (as scripts/quality/walk-timings.ts counts them), or over the corpus case the suite's cost is read by (--ombra: the
// Book of Faces as Lyra, six steps and then eighty watches, a page built for every hour waited): each part timed whole
// (its time includes the parts within it) and counted, per turn, the median and the sum; and of the parts kept from
// one world to the next (KeptParts), how many were worked out, and why each was worked out again where one was kept
// (--why). A profile, not a gate: the quality gate's times are walk-timings'.
//   bun scripts/screen-parts.ts [--ombra] [--why] [--json out.json]
//   PARTS=<file>:<Class>:<static method>[,…] times more
import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { Travel } from '../src/session/travel';
import { AsMeant } from '../test/support/as-meant';
import { GoldenWalk } from '../test/support/golden-walk';
import { Ombra } from '../test/support/ombra';
import { DangerSense } from '../src/presentation/danger-sense';
import { Withheld } from '../src/ui/withheld';
import { ChartModel } from '../src/presentation/chart-model';
import { ChoiceGrouping } from '../src/ui/choice-grouping';
import { TalkWeight } from '../src/presentation/talk-weight';
import { TownPlan } from '../src/ui/town-plan';
import { Itineraries } from '../src/presentation/itinerary';
import { PlayerView } from '../src/presentation/player-view';
import { GlanceReading } from '../src/presentation/glance-reading';
import { Narrator } from '../src/presentation/narrator';
import { MenuTree } from '../src/frame/menu-tree';
import { ScreenModel } from '../src/ui/screen-model';
import { KeptParts } from '../src/presentation/kept-parts';

type Fn = (...a: unknown[]) => unknown;
interface Count { n: number; ms: number }
interface Turn { ms: number; parts: Record<string, Count> }
export class ScreenParts {
  static readonly steps = ['^To the Customs Steps', '>ombra__umbrella_row', '=day 3 14:10', "Take the Judge's stool",
    '?Order the Firsts', '?Give the verdict'];
  private readonly tally = new Map<string, Count>();
  private readonly worked = new Map<string, number>();
  private readonly turns: Turn[] = [];
  private legs = 0;
  why = false;
  // Each part timed where it is asked: the screen's own, the leaf's and the menu's.
  timing(): this {
    const parts: [object, string, string][] = [[ScreenModel, 'build', 'screen'],
      [DangerSense, 'reckon', 'DangerSense.reckon'], [Withheld, 'rows', 'Withheld.rows'],
      [ChartModel, 'kept', 'ChartModel.kept'], [ChoiceGrouping, 'group', 'ChoiceGrouping.group'],
      [TalkWeight, 'shown', 'TalkWeight.shown'], [TownPlan, 'of', 'TownPlan.of'],
      [Itineraries, 'shown', 'Itineraries.shown'], [PlayerView, 'observe', 'PlayerView.observe'],
      [GlanceReading, 'of', 'Glance.reading'], [Narrator, 'leaf', 'Narrator.leaf'], [MenuTree, 'framed', 'MenuTree.framed']];
    for (const [owner, name, label] of parts) { this.wrap(owner, name, label); }
    const t = Travel as unknown as Record<string, Fn>, step = t.step!;
    t.step = this.stepped.bind(this, step);
    KeptParts.told = this.told.bind(this);
    return this;
  }
  async more(spec: string): Promise<void> {
    for (const extra of spec.split(',').filter(Boolean)) {
      const [file, cls, name] = extra.split(':') as [string, string, string];
      const mod = await import(file) as Record<string, object>;
      this.wrap(mod[cls]!, name, `${cls}.${name}`);
    }
  }
  private stepped(step: Fn, ...a: unknown[]): unknown { this.legs++; return step.apply(Travel, a); }
  private told(key: string, why?: string): void {
    const k = `${key.replace(/:.*/, '')}${this.why ? ` ${why ?? '(first)'}` : ''}`;
    this.worked.set(k, (this.worked.get(k) ?? 0) + 1);
  }
  private wrap(owner: object, name: string, label: string): void {
    const o = owner as Record<string, Fn>, f = o[name]!;
    o[name] = this.timed.bind(this, label, f, owner);
  }
  private timed(label: string, f: Fn, that: unknown, ...a: unknown[]): unknown {
    const t = performance.now();
    try { return f.apply(that, a); } finally {
      const c = this.tally.get(label) ?? { n: 0, ms: 0 };
      c.n++; c.ms += performance.now() - t; this.tally.set(label, c);
    }
  }
  // One turn, kept where it set out on no journey.
  async turn(f: () => Promise<unknown>): Promise<void> {
    const before = new Map([...this.tally].map(([k, v]) => [k, { ...v }])), was = this.legs, t0 = performance.now();
    await f();
    const ms = performance.now() - t0;
    if (this.legs !== was) { return; }
    const parts: Record<string, Count> = {};
    for (const [k, v] of this.tally) {
      const b = before.get(k) ?? { n: 0, ms: 0 };
      if (v.n > b.n) { parts[k] = { n: v.n - b.n, ms: v.ms - b.ms }; }
    }
    this.turns.push({ ms, parts });
  }
  async ombra(): Promise<void> {
    const o = await Ombra.start(undefined, 'a', Ombra.one('bard', undefined, 'human', 'Lyra'));
    this.tally.clear(); this.worked.clear();
    for (const step of ScreenParts.steps) { await this.turn(() => o.play(step)); }
    await this.turn(() => o.until(o.watch + 80));
  }
  async walk(): Promise<void> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session);
    r.said();
    this.tally.clear(); this.worked.clear();
    for (const line of GoldenWalk.lines()) { await this.turn(() => AsMeant.ask(r, line)); }
  }
  private static median(xs: number[]): number {
    const s = xs.toSorted((a, b) => a - b);
    return s[Math.floor((s.length - 1) / 2)] ?? 0;
  }
  said(): string[] {
    const turns = this.turns, labels = [...new Set(turns.flatMap(t => Object.keys(t.parts)))];
    const median = ScreenParts.median(turns.map(t => t.ms)).toFixed(1);
    const rows = labels.map(l => {
      const ms = turns.map(t => t.parts[l]?.ms ?? 0), n = turns.reduce((s, t) => s + (t.parts[l]?.n ?? 0), 0);
      return `${l.padEnd(24)} median ${ScreenParts.median(ms).toFixed(2).padStart(7)} ms  sum `
        + `${ms.reduce((a, b) => a + b, 0).toFixed(0).padStart(6)} ms  asked ${n}`;
    });
    const worked = [...this.worked].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, n]) => `worked out ${n}× ${k}`);
    return [`${turns.length} turns setting out on no journey; the median ${median} ms`, ...rows, ...worked];
  }
  json(): string { return JSON.stringify(this.turns); }
}

if (import.meta.main) {
  const parts = new ScreenParts().timing(), out = process.argv.indexOf('--json');
  parts.why = process.argv.includes('--why');
  await parts.more(process.env.PARTS ?? '');
  await (process.argv.includes('--ombra') ? parts.ombra() : parts.walk());
  console.log(parts.said().join('\n'));
  if (out > 0) { writeFileSync(process.argv[out + 1]!, parts.json()); }
}
