#!/usr/bin/env bun
// Presentation's direct reads of the Campaign (OR-8671; the owner, 16 December, asks/2026-12-16-two-kernels.md
// (archived: docs-decisions-2026-12-28)): the Presenter is meant to be a pure function of a versioned reading
// (CampaignReading), never a second pass over the world's truth. Counted two ways, each held to fall by
// test/small/presenter-reads against ratchets.json: the files of src/presentation that import the Campaign itself, or
// its read-only view (CampaignView, OR-10374: a narrower type, the same read made directly), and the world's queries
// they make by hand (a relation tested, related, solved or read for its one value). CampaignReading is the one asker
// and is not counted. A keyword reading of the source, as scripts/canon-reads.ts's: a count to fall, not a verdict on
// any one file.
//   bun scripts/presenter-reads.ts [--list]
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

export interface PresenterRead { file: string; imports: boolean; queries: number }
export class PresenterReads {
  static readonly asker = 'src/presentation/campaign-reading.ts';
  static readonly imports = /from '(?:\.\.\/)+(?:campaign\/campaign|campaign-view)'/;
  static readonly queries = /\b(?:\w*[wW]orld\)?|campaign)\.(?:solve|test|holds|one|related|relates)\(/g;
  static list(): PresenterRead[] {
    const out: PresenterRead[] = [];
    for (const file of [...new Glob('src/presentation/**/*.ts').scanSync('.')].sort()) {
      if (file === this.asker) { continue; }
      const text = readFileSync(file, 'utf8');
      const read = { file, imports: this.imports.test(text), queries: [...text.matchAll(this.queries)].length };
      if (read.imports || read.queries) { out.push(read); }
    }
    return out;
  }
  static count(): { imports: number; queries: number } {
    const all = this.list();
    return { imports: all.filter(r => r.imports).length, queries: all.reduce((n, r) => n + r.queries, 0) };
  }
}

if (import.meta.main) {
  if (process.argv.includes('--list')) {
    for (const r of PresenterReads.list().sort((a, b) => b.queries - a.queries)) {
      console.log(`${String(r.queries).padStart(4)} ${r.imports ? 'imports' : '       '} ${r.file}`);
    }
  }
  console.log(PresenterReads.count());
}
