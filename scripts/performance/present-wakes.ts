#!/usr/bin/env bun
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { ReadoutReads } from '../../src/campaign/readout-reads';
import type { Campaign } from '../../src/campaign/campaign';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { KeptReading, type World } from 'kyr-lang';

// Why who is present (PlayerView.present, kept by ReadoutReads) was worked out again on the golden walk, OR-8596's
// count before building reads finer than their picks: each ask not held, by the readout's parts changed and the
// world's names written since, read whole or picked, and the picks touched (VERBOSE=1 prints each).
//   [VERBOSE=1] bun scripts/performance/present-wakes.ts
type Any = Record<string, any>;
class PresentWakes {
  private readonly why = new Map<string, number>();
  private readonly n = { asks: 0, held: 0, cold: 0 };
  // An ask of a key that names who is present, told: held, the first for its key, or worked out again and why.
  asked(campaign: Campaign, key: string, ask: () => unknown): unknown {
    const R = ReadoutReads as unknown as Any, had = R.kept.get(key);
    const was = had?.module === campaign.world.module ? had.kept : undefined;
    this.n.asks++;
    if (!was) { this.n.cold++; return ask(); }
    const before = R.counted.held as number, value = ask();
    if (R.counted.held > before) { this.n.held++; return value; }
    const reasons = [...(was.readout as Any[]).filter(r => R.now(campaign, r) !== r.stamp).map(r => `readout ${r.part}`),
      ...PresentWakes.written(campaign.world, was.world)];
    const said = reasons.length ? reasons : ['(none found)'];
    for (const r of new Set(said.map(s => s.replace(/:.*/, '')))) { this.why.set(r, (this.why.get(r) ?? 0) + 1); }
    if (process.env.VERBOSE) { console.log(said.join(' | ').replaceAll('\u0000', ':')); }
    return value;
  }
  // ReadoutReads.memo as itself, each ask of who is present told.
  private memo(memo: (...a: unknown[]) => unknown, that: unknown, a: unknown[]): unknown {
    const [campaign, key] = a as [Campaign, string];
    return key.startsWith('present\u0000') ? this.asked(campaign, key, memo.bind(that, ...a)) : memo.apply(that, a);
  }
  private static written(world: World, w: Any): string[] {
    if (!world.agrees([], w.stamped)) { return ['line']; }
    const K = KeptReading as unknown as Any, out: string[] = [];
    (w.reads as string[]).forEach((name, i) => {
      if (world.stamp(name) === w.stamped[i + 1]) { return; }
      const picks = w.picks?.get(name) as Set<string> | undefined;
      if (!picks) { out.push(`whole ${name}`); return; }
      const touched = (K.changed(w.was.get(name), world, name) as string[]).filter(p => picks.has(p));
      if (touched.length) { out.push(`picked ${name}: ${touched.slice(0, 3).join(' ')}`); }
    });
    return out;
  }
  static async main(): Promise<number> {
    const p = new PresentWakes(), R = ReadoutReads as unknown as Any;
    R.memo = new Proxy(R.memo as (...a: unknown[]) => unknown, { apply: p.memo.bind(p) });
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session);
    r.said();
    for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); r.idle(); }
    const { asks, held, cold } = p.n;
    console.log(`present asked ${asks}: held ${held}, first for its key ${cold}, worked out again ${asks - held - cold}`);
    for (const [k, n] of [...p.why].sort((a, b) => b[1] - a[1])) { console.log(`  ${n}\t${k}`); }
    return 0;
  }
}

if (import.meta.main) { process.exit(await PresentWakes.main()); }
