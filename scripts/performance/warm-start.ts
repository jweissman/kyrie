#!/usr/bin/env bun
// A warm fresh start's writing of its country and what its values cost (OR-8067): four new lives begun in one process
// on four seeds (as the lead's profile of 13 December: the fourth is a warm process's fresh start), the fourth taken
// apart, each method's own time alone (JourneyLedger): the country's files written (RegionWriter.files), a value's
// line made and its Kyr read from it (ModuleSource.line, twin), the file parted into what is written of it
// (ModuleSource.filed), what was declared read back beside each file (ModuleSource.sources), JSON's own share, and what
// was declared, by kind.
//   bun scripts/performance/warm-start.ts [seed…]
import '../../src/boot/preload';
import { ModuleSource } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';
import { RegionWriter } from '../../src/world/region-writer';
import { JourneyLedger, type Timed } from './journey-ledger';

export class WarmStart {
  static readonly seeds = ['kite', 'thorn', 'wren', 's0'];
  static readonly timed: Timed[] = [
    { on: RegionWriter, method: 'files', part: 'the country\'s files written (RegionWriter.files)' },
    { on: ModuleSource, method: 'line', part: 'a value\'s line made (ModuleSource.line)' },
    { on: ModuleSource, method: 'twin', part: 'a value\'s Kyr read from its line (ModuleSource.twin)' },
    { on: ModuleSource, method: 'filed', part: 'a file parted (ModuleSource.filed)' },
    { on: ModuleSource, method: 'sources', part: 'what was declared read back (ModuleSource.sources)' },
    { on: JSON, method: 'stringify', part: 'JSON.stringify' }, { on: JSON, method: 'parse', part: 'JSON.parse' }];
  static async start(seed: string): Promise<number> {
    const t = performance.now();
    await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna']));
    return performance.now() - t;
  }
  static kinds(): Record<string, number> {
    const out: Record<string, number> = {}, sources = ModuleSource.sources.bind(ModuleSource);
    ModuleSource.sources = WarmStart.counted.bind(WarmStart, sources, out);
    return out;
  }
  private static async counted(sources: typeof ModuleSource.sources, out: Record<string, number>,
    ...of: Parameters<typeof ModuleSource.sources>) {
    const read = await sources(...of);
    for (const d of read.flatMap(s => s?.declared ?? [])) {
      const kind = Object.keys(d).find(k => !['kyr', 'provenance', 'at'].includes(k)) ?? '?';
      out[kind] = (out[kind] ?? 0) + 1;
    }
    return read;
  }
}
if (import.meta.main) {
  const seeds = process.argv.slice(2).length ? process.argv.slice(2) : WarmStart.seeds, ledger = new JourneyLedger();
  for (const seed of seeds.slice(0, -1)) { console.log(`${seed}: ${(await WarmStart.start(seed)).toFixed(0)} ms`); }
  const kinds = WarmStart.kinds();
  ledger.wrap(WarmStart.timed); ledger.begin();
  const ms = await WarmStart.start(seeds.at(-1)!), charges = ledger.end();
  console.log(`${seeds.at(-1)}, warm: ${ms.toFixed(0)} ms`, '\n');
  for (const c of [...charges.values()].sort((a, b) => b.ms - a.ms)) {
    console.log(`${c.ms.toFixed(1).padStart(8)} ms own  ${c.whole.toFixed(1).padStart(8)} ms whole  ${String(c.calls)
      .padStart(7)} calls  ${c.part}`);
  }
  console.log('\nDeclared, by kind (read back):', JSON.stringify(kinds));
}
