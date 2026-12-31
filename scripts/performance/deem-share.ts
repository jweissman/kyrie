#!/usr/bin/env bun
// Where Deem is drawn, and what it costs
// (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28)): a new life on the golden
// walk's world started, then the walk's turns, with every Deem entry point timed (a template drawn, a runtime
// bootstrapped, an expression evaluated or parsed) beside Costs' own stages (Kyr parsed, modules installed, rules
// fired, the act). Each Deem figure counts its outermost call alone, so a draw's own evaluations are within the draw.
//   scripts/machine/heavy.sh bun scripts/performance/deem-share.ts [--turns n] [--callers] [--reach]
// --reach: of what the start wrote into the world (its entities by type, its people), how much the walk ever showed
// the player (an id in a frame the runner said or a leaf it led with): what a lazy world would not have drawn yet.
// --callers: who calls into Deem on the walk's turns (the first two frames outside Deem), by count; it slows the walk.
import '../../src/boot/preload';
import { Deem, Generator, Template } from 'deem';
import { Costs, type Tally } from '../../src/costs';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { KyrTemplates } from '../../src/world/kyr-template';

type Fn = (...a: unknown[]) => unknown;
interface Part { n: number; ms: number; open: number }
// An instance is one entry point's timing (a Proxy's handler): its outermost call alone, and for Deem's entry points
// the outermost of any of them.
class DeemShare implements ProxyHandler<Fn> {
  constructor(private readonly at: Part, private readonly deem: boolean) {}
  apply(f: Fn, that: unknown, a: unknown[]): unknown {
    const { at, deem } = this;
    at.n++;
    if (at.open || (deem && DeemShare.deemOpen)) { return f.apply(that, a); }
    if (deem && DeemShare.callers) { DeemShare.caller(); }
    const t0 = performance.now();
    at.open++; if (deem) { DeemShare.deemOpen++; }
    try { return f.apply(that, a); } finally {
      at.open--; if (deem) { DeemShare.deemOpen--; }
      at.ms += performance.now() - t0;
    }
  }

  static readonly parts = new Map<string, Part>();
  // Every Deem call is one family: its outermost call alone is timed, whichever entry point it came in by.
  static deemOpen = 0;
  // Who called into Deem from outside it (--callers): the first two frames of the stack outside Deem, by count.
  static callers?: Map<string, number>;
  static caller(): void {
    const frames = (new Error().stack ?? '').split('\n').slice(3);
    const outside = frames.filter(f => !f.includes('node_modules/deem') && !f.includes('deem-share'));
    const key = outside.slice(0, 2).map(at => at.replace(/^.*\/(src|web|scripts|test)\//, '$1/').replace(/\)$/, '')
      .replace(/:\d+$/, '')).join(' < ') || '?';
    this.callers!.set(key, (this.callers!.get(key) ?? 0) + 1);
  }
  static wrap(owner: Record<string, Fn>, name: string, label: string, deem = true): void {
    const f = owner[name]!, at: Part = { n: 0, ms: 0, open: 0 };
    this.parts.set(label, at);
    owner[name] = new Proxy(f, new DeemShare(at, deem));
  }
  static snapshot(): Map<string, { n: number; ms: number }> {
    return new Map([...this.parts].map(([k, p]) => [k, { n: p.n, ms: p.ms }]));
  }
  static since(was: Map<string, { n: number; ms: number }>): Record<string, { n: number; ms: number }> {
    return Object.fromEntries([...this.parts].map(([k, p]) => [k, { n: p.n - was.get(k)!.n,
      ms: Math.round((p.ms - was.get(k)!.ms) * 10) / 10 }]));
  }
  // Each type of entity: how many the world holds, and how many of them any frame of the walk named.
  static reach(entities: readonly { id: string; type: string }[], shown: string[]): Record<string, [number, number]> {
    const text = shown.join('\n'), out: Record<string, [number, number]> = {};
    for (const e of entities) {
      const row = out[e.type] ??= [0, 0];
      row[0]++;
      if (text.includes(`"${e.id}"`) || text.includes(`${e.id}`)) { row[1]++; }
    }
    return out;
  }
  static costs(t: Tally): Record<string, { n: number; ms: number }> {
    return Object.fromEntries(Object.entries(t).map(([k, c]) => [k, { n: c.n, ms: Math.round(c.ms) }]));
  }
  static async main(args: string[]): Promise<number> {
    const turnsAt = args.indexOf('--turns'), turns = turnsAt >= 0 ? Number(args[turnsAt + 1]) : Infinity;
    this.wrap(Generator as unknown as Record<string, Fn>, 'gen', 'deem: template drawn (Generator.gen)');
    this.wrap(Template as unknown as Record<string, Fn>, 'bootstrapDeem', 'deem: runtime bootstrapped');
    this.wrap(Deem.prototype as unknown as Record<string, Fn>, 'evaluate', 'deem: expression evaluated');
    this.wrap(Deem as unknown as Record<string, Fn>, 'parse', 'deem: expression parsed (Deem.parse)');
    for (const m of ['parse', 'choose', 'declared', 'met', 'written', 'declaredWhere', 'group']) {
      this.wrap(KyrTemplates as unknown as Record<string, Fn>, m, `kyr template: ${m}`, false);
    }
    const before = this.snapshot(), mark = Costs.mark(), t0 = performance.now();
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session);
    r.said();
    const startMs = performance.now() - t0;
    const start = { ms: Math.round(startMs), deem: this.since(before), costs: this.costs(Costs.since(mark)) };
    if (args.includes('--callers')) { this.callers = new Map(); }
    const walkBefore = this.snapshot(), walkMark = Costs.mark(), times: number[] = [];
    let n = 0;
    const shown: string[] = [JSON.stringify([r.last, r.leaf])];
    for (const line of GoldenWalk.lines()) {
      if (n++ >= turns) { break; }
      const t = performance.now();
      await AsMeant.ask(r, line);
      times.push(performance.now() - t);
      if (args.includes('--reach')) { shown.push(JSON.stringify([r.last, r.leaf])); }
      r.idle();
    }
    const reach = args.includes('--reach') ? DeemShare.reach(r.session.campaign.module.entities, shown) : undefined;
    const walkMs = times.reduce((a, b) => a + b, 0), sorted = [...times].sort((a, b) => a - b);
    const median = Math.round(sorted[Math.floor(sorted.length / 2)]! * 10) / 10;
    const walk = { turns: times.length, ms: Math.round(walkMs), median,
      deem: this.since(walkBefore), costs: this.costs(Costs.since(walkMark)) };
    const callers = Object.fromEntries([...this.callers ?? []].sort((a, b) => b[1] - a[1]).slice(0, 20));
    console.log(JSON.stringify({ start, walk, callers, reach }, null, 1));
    return 0;
  }
}
if (import.meta.main) { process.exit(await DeemShare.main(process.argv.slice(2))); }
