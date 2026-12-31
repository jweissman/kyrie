#!/usr/bin/env bun
import '../../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KyrCorpus, type CorpusRead } from './corpus';
import { Forms } from './forms';
import { Idioms } from './idioms';
import { Machines } from './machines';
import { Leftovers } from './leftovers';
import { Twins } from './twins';

// The Kyr corpus's anatomy (packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md): every module of data/ read
// once by the parser and handed to each cut, which keeps only its counts. Prints the cuts as JSON; --write keeps them
// in doc/architecture/kyr-corpus-census.json, which the anatomy cites. bun scripts/kyr-corpus/census.ts
// [forms|idioms|machines|leftovers|twins] [--under=data/adventures] [--write]
export class Census {
  static readonly kept = 'doc/architecture/kyr-corpus-census.json';
  readonly forms = new Forms();
  readonly idioms = new Idioms();
  readonly machines = new Machines(this.idioms);
  readonly leftovers = new Leftovers();
  readonly twins = new Twins();
  refused: string[] = [];
  modules = 0;
  run(under: string): this {
    KyrCorpus.each(read => { this.take(read); }, under);
    return this;
  }
  // One module handed to every cut (or, refused, its words kept so that nothing it says is counted dead).
  take(read: CorpusRead): void {
    this.modules++;
    if (!read.module) { this.refused.push(read.file); this.leftovers.takeRefused(read.text); return; }
    const declarations = Forms.declarations(read.module, read.text);
    const lineOf = new Map(declarations.map(d => [d.line, d.tally.lines]));
    const where = { file: read.file, owner: read.owner, lineOf };
    this.forms.take(read.module, read.text, read);
    this.idioms.take(read.module, where);
    this.machines.take(read.module, where);
    this.leftovers.take(read.module, where);
    this.twins.take(read.module, where);
  }
  report(): Record<string, unknown> {
    return { modules: this.modules, refused: this.refused, forms: this.forms.report(), idioms: this.idioms.report(),
      machines: this.machines.report(), leftovers: this.leftovers.report(), twins: this.twins.report() };
  }
  static main(args: string[]): number {
    const under = args.find(a => a.startsWith('--under='))?.slice(8) ?? 'data';
    const cut = args.find(a => !a.startsWith('--'));
    const report = new Census().run(under).report();
    const shown = cut ? { [cut]: report[cut] } : report;
    console.log(JSON.stringify(shown, null, 1));
    if (args.includes('--write')) { writeFileSync(join(KyrCorpus.root, this.kept), `${JSON.stringify(report, null, 1)}\n`); }
    return 0;
  }
}
if (import.meta.main) { process.exit(Census.main(process.argv.slice(2))); }
