#!/usr/bin/env bun
import { PlayTool } from '../../src/cli/play-tool';
import { WalkTimings } from '../quality/walk-timings';
import { Costs } from '../../src/costs';
import { Runner } from '../../src/cli/runner';
import { Travel } from '../../src/session/travel';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';

// The golden walk's still turns (no leg of a journey taken), each timed whole and unwrapped, the runner's idle between
// turns untimed as the quality walk's: the median and p95 of WALKS walks (default 3), each its own start. PARTS names
// static methods to time too (or an instance's, `<Class>#<method>`), each whole where it is outermost: its mean a
// still turn, and its calls a still turn (nested ones counted too). Run a base and a branch interleaved, on the same
// machine, and read the parts, which a loaded machine moves less than the whole; and each still turn's quickest of
// the walks (the walk is the same each time, turn for turn), which a machine shared with other runs moves least.
//   [WALKS=n] [PARTS=<file>:<Class>:<static method>|<file>:<Class>#<method>[,…]] bun scripts/performance/still-turns.ts
type Fn = (...a: unknown[]) => unknown;
interface Part { ms: number; open: number; calls: number }
class StillTurns {
  private readonly parts = new Map<string, Part>();
  private legs = 0;
  private still = 0;
  async wrap(spec: string): Promise<void> {
    // <file>:<Class>:<static method>, or <file>:<Class>#<method>: an instance's, timed on the class's prototype.
    const [file, named, method] = spec.split(':') as [string, string, string | undefined];
    const [cls, instance] = named.split('#') as [string, string | undefined], name = instance ?? method!;
    const exported = (await import(`${process.cwd()}/${file}`) as Record<string, { prototype: object }>)[cls]!;
    const owner = (instance ? exported.prototype : exported) as Record<string, Fn>;
    const at = { ms: 0, open: 0, calls: 0 }, f = owner[name]!;
    this.parts.set(instance ? named : `${cls}.${name}`, at);
    // As the method itself, called on whatever it is called on (the class, or an instance).
    owner[name] = new Proxy(f, { apply: StillTurns.applied.bind(null, at) });
  }
  private static applied(at: Part, f: Fn, that: unknown, a: unknown[]): unknown {
    return StillTurns.timed(at, f, that, ...a);
  }
  private static timed(at: Part, f: Fn, that: unknown, ...a: unknown[]): unknown {
    at.calls++;
    if (at.open) { return f.apply(that, a); }
    const t0 = performance.now();
    at.open++;
    try { return f.apply(that, a); } finally { at.open--; at.ms += performance.now() - t0; }
  }
  private static q(xs: number[], p: number): number {
    return [...xs].sort((a, b) => a - b)[Math.floor(p * (xs.length - 1))]!;
  }
  private said(xs: number[]): string {
    return `p50 ${StillTurns.q(xs, 0.5).toFixed(1)} p95 ${StillTurns.q(xs, 0.95).toFixed(1)}`;
  }
  async walk(): Promise<number[]> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session), still: number[] = [];
    r.said();
    const decisions: number[] = [], legalTimes: number[] = [];
    WalkTimings.timing(journey.session.campaign);
    for (const line of GoldenWalk.lines()) {
      const was = this.legs, t0 = performance.now(), had = [...this.parts.values()].map(p => [p.ms, p.calls] as const);
      const before = Costs.mark();
      await AsMeant.ask(r, line);
      const { act, legal } = Costs.since(before);
      if (this.legs === was && act?.n === 1) {
        decisions.push(act.ms + (legal?.ms ?? 0));
        legalTimes.push(legal?.ms ?? 0);
      }
      const ms = performance.now() - t0;
      r.idle();
      if (this.legs === was) { still.push(ms); this.still++; } else {
        [...this.parts.values()].forEach((p, i) => { [p.ms, p.calls] = had[i]!; });
      }
    }
    console.log('Decision', decisions.length, this.said(decisions), 'legal', this.said(legalTimes));
    return still;
  }
  private stepped(step: Fn, ...a: unknown[]): unknown { this.legs++; return step.apply(Travel, a); }
  static async main(): Promise<number> {
    const s = new StillTurns(), t = Travel as unknown as Record<'step', Fn>, step = t.step, all: number[] = [];
    let least: number[] = [];
    for (const spec of (process.env.PARTS ?? '').split(',').filter(Boolean)) { await s.wrap(spec); }
    t.step = s.stepped.bind(s, step);
    for (let w = 0; w < Number(process.env.WALKS ?? 3); w++) {
      const still = await s.walk();
      console.log(`walk ${w}: ${still.length} still turns, ${s.said(still)} ms`);
      all.push(...still);
      least = w ? least.map((m, i) => Math.min(m, still[i] ?? m)) : still;
    }
    t.step = step;
    console.log(`all: ${s.said(all)} mean ${(all.reduce((a, b) => a + b, 0) / all.length).toFixed(1)} ms`);
    console.log(`quickest: ${s.said(least)} mean ${(least.reduce((a, b) => a + b, 0) / least.length).toFixed(1)} ms`);
    for (const [k, p] of s.parts) { console.log(`${k}: ${(p.ms / s.still).toFixed(2)} ms, ${(p.calls / s.still).toFixed(1)} calls a still turn`); }
    return 0;
  }
}

if (import.meta.main) { process.exit(await StillTurns.main()); }
