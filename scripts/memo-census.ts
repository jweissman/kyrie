#!/usr/bin/env bun
// The memos a process keeps outside the caches' registry (OR-7971; cache-spike.md): every Map and WeakMap made as a
// module loads (a class's static field, or a module's own constant), by layer (scripts/layers.ts). The one way to keep
// a memo is the registry (kyr-lang's Caches: named, weighed, under one budget, reported); each layer's count of those
// not yet registered may only fall (test/small/memo-census, against ratchets.json), a fall written back
// (`bun scripts/memo-census.ts --write`) so that the count holds the gain. A Map made at load that is no memo (a table
// filled once, a registry of handlers) is counted too: moving it, or making it a record, is what lowers the count.
// What each holds after a walk is weighed by scripts/performance/memo-weights.ts.
//   bun scripts/memo-census.ts [--write] [--list]
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Layers, type Layer } from './layers';
import { Ratchets } from './ratchet-ledger';

export class MemoCensus {
  static readonly roots = ['packages/kyr-lang/src', 'src', 'web/engine'];
  // A static field or a module's own constant made a Map or WeakMap.
  static readonly made = new RegExp('^(?:\\s*(?:(?:private|protected|public)\\s+)?static\\s+(?:readonly\\s+)?[#\\w]+'
    + '|(?:export\\s+)?const\\s+\\w+)(?:\\??\\s*:[^=]+)?\\s*=\\s*new\\s+(?:Weak)?Map\\b');
  static found(): { file: string; line: number; layer: Layer }[] {
    const out: { file: string; line: number; layer: Layer }[] = [];
    for (const root of this.roots) {
      for (const file of [...new Glob(`${root}/**/*.ts`).scanSync('.')].sort()) {
        const layer = Layers.of(file);
        if (!layer || file.endsWith('.d.ts')) { continue; }
        readFileSync(file, 'utf8').split('\n').forEach((text, i) => {
          if (this.made.test(text)) { out.push({ file, line: i + 1, layer }); }
        });
      }
    }
    return out;
  }
  // Each layer's count, every layer named.
  static count(): Record<Layer, number> {
    const out: Record<Layer, number> = { lang: 0, runtime: 0, player: 0, setting: 0, client: 0 };
    for (const f of this.found()) { out[f.layer] += 1; }
    return out;
  }
}

if (import.meta.main) {
  const counts = MemoCensus.count();
  if (process.argv.includes('--list')) { for (const f of MemoCensus.found()) { console.log(`${f.layer}\t${f.file}:${f.line}`); } }
  console.log(Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(' · '));
  if (process.argv.includes('--write')) { Ratchets.update(Ratchets.falling('memo-census', counts)); }
}
