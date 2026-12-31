#!/usr/bin/env bun
import '../../src/boot/preload';
import { KeptReading } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { KeptParts } from '../../src/presentation/kept-parts';
import { PresenterNode } from '../../src/presentation/presenter-graph';
import { StockOpenings } from '../../src/world/stock-openings';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { HonestPlayer } from '../../test/support/honest-player';

// What the keepers work out afresh (KeptReading.read, frame-parts' keptReads), by who asked: each fresh reading
// charged to the first caller outside the keepers, its own time (the readings within it charged to theirs), and the
// KeptParts parts and presenter nodes worked out again with why (written names, a new `from`, none kept). Over the
// golden walk, or (LEAD=<seed>) the honest player's walk of test/no-lead-round. A profile for OR-9743, not a gate.
//   [LEAD=a1] bun scripts/performance/kept-recomputes.ts
type Fn = (...a: unknown[]) => unknown;
const keepers = new RegExp(['kept-reading', 'kept-parts', 'world-memo', 'presenter-graph', 'world-reads',
  'asked-entities', 'observation-text', 'kept-recomputes', '<anonymous>', 'native'].join('|'));
class KeptRecomputes {
  private readonly own = new Map<string, { ms: number; n: number }>();
  private readonly why = new Map<string, number>();
  private readonly stack: number[] = [];
  private turns = 0;
  private caller(): string {
    const lines = (new Error().stack ?? '').split('\n').slice(2);
    const line = lines.find(l => /\bat /.test(l) && !keepers.test(l)) ?? '?';
    const m = /at (?:([\w.<>$]+) )?\(?(?:.*\/)?([\w.-]+\.ts)/.exec(line);
    return m ? `${m[2]}:${m[1] ?? '?'}` : line.trim();
  }
  wrap(): void {
    Error.stackTraceLimit = 40;
    const R = KeptReading as unknown as Record<'read', Fn>;
    R.read = this.reading.bind(this, R.read.bind(KeptReading));
    KeptParts.told = this.tell.bind(this, 'part');
    PresenterNode.told = this.node.bind(this);
  }
  // A fresh reading, charged its own time (the readings within it charged to theirs) to who asked it.
  private reading(read: Fn, ...a: unknown[]): unknown {
    const label = this.caller(), start = performance.now();
    this.stack.push(0);
    try { return read(...a); } finally {
      const whole = performance.now() - start, inner = this.stack.pop()!;
      if (this.stack.length) { this.stack[this.stack.length - 1]! += whole; }
      const o = this.own.get(label) ?? { ms: 0, n: 0 };
      o.ms += whole - inner; o.n++; this.own.set(label, o);
    }
  }
  private node(node: string, key: string, why?: string): void { this.tell(`node ${node}`, key.length > 30 ? '' : key, why); }
  private tell(kind: string, key: string, why?: string): void {
    const said = `${kind} ${key.slice(0, 40)} — ${(why ?? 'none kept').replace(/\(\d+ picked\)/g, '(picked)').slice(0, 90)}`;
    this.why.set(said, (this.why.get(said) ?? 0) + 1);
  }
  async golden(): Promise<void> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    this.wrap();
    const r = new Runner(journey.session);
    for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); this.turns++; }
  }
  async lead(seed: string): Promise<void> {
    const opening = seed === 'iscoed' ? GoldenWalk.opening : StockOpenings.none;
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna',
      '--opening', opening]));
    this.wrap();
    const s = journey.session, h = new HonestPlayer(s);
    for (let i = 0; i < 100 && s.campaign.running; i++) {
      this.turns++;
      try { if (!await h.step()) { break; } } catch { break; }
    }
  }
  report(): string[] {
    const n = this.turns, rows = [...this.own].sort((a, b) => b[1].ms - a[1].ms).slice(0, 30);
    const whys = [...this.why].sort((a, b) => b[1] - a[1]).slice(0, 45);
    return [`${n} turns`, '', '| Asked by | own ms a turn | readings a turn |', '|---|---:|---:|',
      ...rows.map(([k, v]) => `| ${k} | ${(v.ms / n).toFixed(2)} | ${(v.n / n).toFixed(1)} |`),
      '', '| Worked out again, and why | times |', '|---|---:|', ...whys.map(([k, v]) => `| ${k} | ${v} |`)];
  }
}

if (import.meta.main) {
  const k = new KeptRecomputes();
  if (process.env.LEAD) { await k.lead(process.env.LEAD); } else { await k.golden(); }
  console.log(k.report().join('\n'));
}
