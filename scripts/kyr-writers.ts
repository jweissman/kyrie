#!/usr/bin/env bun
// The writers' census (OR-2155;
// packages/kyr-lang/doc/design/direction-2026-11-28-two-kyrs.md (archived: docs-prune-2026-12-28): "nothing but an
// author
// and the compiler reads or writes Kyr text"): the engine's files that write World Kyr as text for the parser to read
// back (a generator's `Relation …`, `Observe … at …`, ` Topic … with …` in a string), by how many declarations each
// writes, and the templates (.kyrt) it fills. A generator should declare its values (ModuleSource), the silver form,
// not text. Held as a ratchet that may only fall (test/small/kyr-writers, ratchets.json): no new writer, no writer
// writing more. The language's own files (kyr-lang) and the authoring tools that write a module for an author to keep
// (src/cli: kyrie new, the lints' advice) are not the engine's writers. And, beside it, what a new world on s0 writes
// and parses at its start (--start: the parse store set aside, so that every text is read afresh). bun
// scripts/kyr-writers.ts the counts, by folder and by the files with most bun scripts/kyr-writers.ts --write the
// baseline written again (it may only fall) bun scripts/kyr-writers.ts --start and the bytes a new world on s0 parses
// as it begins
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Glob } from 'bun';
import { Ratchets } from './ratchet-ledger';

export interface Writers { files: Record<string, number>; templates: number }
export class KyrWriters {
  static readonly words = ['Relation', 'Measure', 'Rule', 'Topic', 'Place', 'Passage', 'Observe', 'Initially', 'Entity',
    'Person', 'Thing', 'Action', 'Event', 'Discovery', 'Objective', 'Kind', 'Query', 'Exit', 'Item', 'Hazard', 'Promise',
    'Occasion', 'Situation', 'Company', 'Pursuit', 'Route', 'Ending', 'Chapter', 'Milestone', 'During', 'Verb'];
  // A declaration begun in a string: its word, its name (words and holes, a hole whatever it holds: `${r.id}`,
  // `${id}_seen`), then what follows a name in Kyr.
  static readonly declaration = new RegExp(String.raw`[\x60'"]\s*(?:${KyrWriters.words.join('|')})\s+`
    + String.raw`(?:\w|\$\{[^}\x60]*\})+`
    + String.raw`(?:\s*[(:"\x60]|\s+(?:with|at|near|when|is|of|for|between|from|to|beside|within|heard)\b)`, 'g');
  // Not written but said, or looked for: a complaint that names a declaration (`Kind ${spec.id} is like …, which is no
  // kind`), and a text searched for one (`lines.includes(\`Place ${home.id}_u_${r} \`)`, a reader of Kyr text).
  static readonly unwritten = /(?:Error|includes|startsWith|indexOf)\(\s*$/;
  // How many declarations a text writes as text.
  static found(text: string): number {
    return [...text.matchAll(this.declaration)]
      .filter(m => !this.unwritten.test(text.slice(Math.max(0, m.index - 40), m.index))).length;
  }
  static census(root = '.'): Writers {
    const files: Record<string, number> = {};
    for (const f of [...new Glob('src/**/*.ts').scanSync(root)].sort()) {
      if (f.startsWith('src/cli/')) { continue; }
      const n = this.found(readFileSync(`${root}/${f}`, 'utf8'));
      if (n) { files[f] = n; }
    }
    return { files, templates: [...new Glob('data/**/*.kyrt').scanSync(root)].length };
  }
  static kept(): Writers {
    const ledger = Ratchets.read('ratchets.json'), templates = ledger['kyr-writers.templates'];
    if (!templates || templates.direction !== 'min') { throw new Error('Missing Kyr writer template ratchet'); }
    const files = Object.fromEntries(Object.entries(Ratchets.group('kyr-writers.files')).filter(([, value]) => value > 0));
    return { files, templates: templates.value };
  }
  static update(now: Writers): void {
    const kept = this.kept();
    if (now.templates > kept.templates || Object.entries(now.files)
      .some(([file, value]) => value > (kept.files[file] ?? 0))) {
      throw new Error('Kyr writers increased');
    }
    Ratchets.update({ ...Ratchets.falling('kyr-writers.files', now.files),
      'kyr-writers.templates': { direction: 'min', value: now.templates } });
  }
  private static async started(): Promise<string> {
    await import('../src/boot/preload');
    const { ParseCache } = await import('kyr-lang');
    const { Costs } = await import('../src/costs');
    const { PlayTool } = await import('../src/cli/play-tool');
    ParseCache.store = undefined;
    const mark = Costs.mark(), t0 = performance.now();
    await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']));
    const parse = Costs.since(mark).parse;
    return `a new world on s0: ${parse?.n ?? 0} texts parsed, ${Math.round((parse?.bytes ?? 0) / 1024)} KB, `
      + `${Math.round(parse?.ms ?? 0)} ms, the start ${Math.round(performance.now() - t0)} ms`;
  }
  static async main(args: string[]): Promise<number> {
    const now = this.census();
    if (args.includes('--write')) { this.update(now); }
    const by = new Map<string, number>();
    for (const f of Object.keys(now.files)) { by.set(dirname(f), (by.get(dirname(f)) ?? 0) + 1); }
    const all = Object.values(now.files).reduce((a, b) => a + b, 0);
    console.log(`${Object.keys(now.files).length} files write ${all} declarations as text; ${now.templates} templates`);
    for (const [dir, n] of [...by].sort((a, b) => b[1] - a[1])) { console.log(`  ${String(n).padStart(3)} in ${dir}`); }
    for (const [f, n] of Object.entries(now.files).sort((a, b) => b[1] - a[1]).slice(0, 12)) {
      console.log(`  ${String(n).padStart(4)}  ${f}`);
    }
    if (args.includes('--start')) { console.log(await this.started()); }
    return 0;
  }
}
if (import.meta.main) { process.exitCode = await KyrWriters.main(process.argv.slice(2)); }
