#!/usr/bin/env bun
import '../../src/boot/preload';
import { World } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { Travel } from '../../src/session/travel';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';

// The world's questions a command of the golden walk (OR-8596): every test, related, relatedTo, one and number asked of
// a World, counted where it is outermost (a question asked while answering another is the first's), and each put down
// to the project's code that asked it (the first frame of src/ on its stack). The runner's idle between commands (the
// fights reckoned ahead) is apart, as the still turn's; STILL=1 counts the still turns alone (no leg of a journey
// taken, as scripts/performance/still-turns.ts reads them). Reads the askers to cut first: the callers that ask the
// most, each the same as the last turn mostly
// (doc/architecture/perf/stable-parts-2026-12-19.md). SKIP names files whose frames
// are passed over, to put a question down to who asked the asker.
//   [TOP=n] [STILL=1] [SKIP=<file>,…] bun scripts/performance/world-askers.ts
type Fn = (...a: unknown[]) => unknown;
interface Asker { n: number; ms: number }
class WorldAskers {
  private open = 0;
  private counting = false;
  private readonly askers = new Map<string, Asker>();
  private total = 0;
  private ms = 0;
  private legs = 0;
  wrap(name: string): void {
    const proto = World.prototype as unknown as Record<string, Fn>, f = proto[name]!;
    proto[name] = new Proxy(f, { apply: this.asked.bind(this) });
  }
  private stepped(step: Fn, ...a: unknown[]): unknown { this.legs++; return step.apply(Travel, a); }
  private asked(f: Fn, that: unknown, a: unknown[]): unknown {
    if (this.open || !this.counting) { return f.apply(that, a); }
    const who = WorldAskers.asker(new Error().stack ?? ''), t0 = performance.now();
    this.open++;
    try { return f.apply(that, a); } finally {
      this.open--;
      const ms = performance.now() - t0, at = this.askers.get(who) ?? { n: 0, ms: 0 };
      at.n++; at.ms += ms; this.total++; this.ms += ms;
      this.askers.set(who, at);
    }
  }
  private kept(): { total: number; ms: number; askers: [string, Asker][] } {
    return { total: this.total, ms: this.ms, askers: [...this.askers].map(([k, a]) => [k, { ...a }]) };
  }
  private back(had: ReturnType<WorldAskers['kept']>): void {
    this.total = had.total; this.ms = had.ms; this.askers.clear();
    for (const [k, a] of had.askers) { this.askers.set(k, a); }
  }
  // The first frame of the project's own code (src/), by its function and file:line.
  private static asker(stack: string): string {
    const skip = process.env.SKIP?.split(',') ?? [];
    const line = stack.split('\n').find(l => l.includes('/src/') && !l.includes('/packages/')
      && !skip.some(f => l.includes(f))) ?? '(kyr-lang)';
    const m = /at (?:new )?([^ ]+) \(.*\/(src\/[^)]+?):(\d+):\d+\)/.exec(line);
    return m ? `${m[1]} ${m[2]}:${m[3]}` : line.trim();
  }
  static async main(): Promise<number> {
    const s = new WorldAskers(), t = Travel as unknown as Record<'step', Fn>, step = t.step;
    for (const name of ['test', 'related', 'relatedTo', 'one', 'number']) { s.wrap(name); }
    t.step = s.stepped.bind(s, step);
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session);
    r.said();
    let commands = 0;
    for (const line of GoldenWalk.lines()) {
      const legs = s.legs, had = s.kept();
      s.counting = true;
      await AsMeant.ask(r, line);
      s.counting = false;
      r.idle();
      // A turn that took a leg of a journey is not still: what it asked is let go.
      if (process.env.STILL && s.legs !== legs) { s.back(had); continue; }
      commands++;
    }
    const said = process.env.STILL ? 'still turns' : 'commands';
    console.log(`${commands} ${said}: ${(s.total / commands).toFixed(0)} questions, ${(s.ms / commands).toFixed(1)} ms each`);
    const top = [...s.askers].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.TOP ?? 25));
    for (const [who, a] of top) {
      console.log(`${(a.n / commands).toFixed(0).padStart(6)} ${(a.ms / commands).toFixed(2).padStart(6)} ms  ${who}`);
    }
    return 0;
  }
}

if (import.meta.main) { process.exit(await WorldAskers.main()); }
