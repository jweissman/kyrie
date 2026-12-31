#!/usr/bin/env bun
// The memos the engine makes as it loads, counted and weighed after the experience gate's walk (OR-7971; the spike,
// doc/architecture/mission-22/beta/cache-spike.md (archived: docs-prune-2026-12-28)): every Map and WeakMap made while
// the engine imports is recorded
// with the line that made it, each strong one's gets counted as hits and misses through the walk, and after it the
// largest are weighed by peeling: each cleared in turn, the heap collected, and what fell is its weight.
//   scripts/machine/heavy.sh bun scripts/performance/memo-weights.ts [--peel 30] [--json]
// The registered caches (kyr-lang's Caches) are reported beside them, by their own weights.
import '../../src/boot/preload';
import { gcAndSweep, heapStats } from 'bun:jsc';
import { CountedMap } from './counted-map';

interface Weighed { at: string; entries: number; mb: number; hits: number; misses: number }
class MemoWeights {
  static async heapMb(): Promise<number> { await Bun.sleep(1); gcAndSweep(); return heapStats().heapSize / 1048576; }
  static async main(args: string[]): Promise<void> {
    const peel = Number(args[args.indexOf('--peel') + 1] || 30);
    CountedMap.install();
    const { WalkTimings } = await import('../quality/walk-timings');
    const { Caches } = await import('kyr-lang');
    CountedMap.restore();
    const made = CountedMap.made, atLoad = made.length, weakAtLoad = made.filter(m => m.weak).length;
    const t = performance.now();
    await WalkTimings.played();
    const walked = performance.now() - t, before = await this.heapMb(), registered = Caches.report();
    const strong = made.filter(m => !m.weak).map(m => ({ m, map: m.ref.deref() as Map<unknown, unknown> | undefined }))
      .filter(x => x.map && x.map.size > 0).sort((a, b) => b.map!.size - a.map!.size);
    // Peeled by entries, the most first: the weight is what the heap gives back once it is cleared.
    const weighed: Weighed[] = [];
    for (const { m, map } of strong.slice(0, peel)) {
      const entries = map!.size, b = await this.heapMb();
      map!.clear();
      weighed.push({ at: m.at, entries, mb: Math.round((b - await this.heapMb()) * 10) / 10, hits: m.hits,
        misses: m.misses });
    }
    const out = { atLoad, weakAtLoad, strongHolding: strong.length, walkedMs: Math.round(walked),
      heapAfterWalkMb: Math.round(before), heapAfterPeelMb: Math.round(await this.heapMb()),
      weighed: weighed.sort((a, b) => b.mb - a.mb), registered, budget: Caches.budget };
    if (args.includes('--json')) { console.log(JSON.stringify(out, null, 1)); return; }
    console.log(`made at load: ${atLoad} (${weakAtLoad} weak); strong holding after the walk: ${strong.length}`);
    console.log(`walk ${out.walkedMs} ms; heap after it ${out.heapAfterWalkMb} MB, after the peel ${out.heapAfterPeelMb} MB`);
    for (const w of out.weighed) {
      console.log(`${String(w.mb).padStart(6)} MB ${String(w.entries).padStart(7)} entries  hits ${w.hits} `
        + `misses ${w.misses}  ${w.at}`);
    }
    for (const c of registered) {
      console.log(`registered ${c.layer}/${c.name}: ${c.entries} entries ${Math.round(c.bytes / 104857.6) / 10} MB `
        + `hits ${c.hits} misses ${c.misses} evicted ${c.evicted}`);
    }
    console.log(`budget ${Caches.budget}`);
  }
}
await MemoWeights.main(process.argv.slice(2));
process.exit(0);
