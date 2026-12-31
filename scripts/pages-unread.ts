#!/usr/bin/env bun
// The journey specs that keep pages no one reads (OR-9568): a spec file that begins a journey of a campaign
// (Journey.start, Kept.journey) that keeps its pages (no `pages: 'read'`), and reads no page: neither its own code nor
// a module of test/support or a tool of src/cli it imports reads a step's page, the journey's pages or its chapters
// (`.page`, `.latest`, `.chapter`, its steps other than their count), asks a tiny world's pages (`pages: true`) or
// traces them. Such a journey builds a page at every step for nothing (Journey.pagesAre, OR-9566: two fifths of an
// adventure's step). A keyword reading of the source, as scripts/world-starters.ts's: a count to be held to fall
// (test/small/pages-unread.test.ts), not a verdict on any one file; a journey begun to read its pages only as they are
// told, read later, says so (StepPage), so a file the reading misses fails loudly, never quietly.
//   bun scripts/pages-unread.ts [--list]
import { Glob } from 'bun';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Texts } from './texts';

export class PagesUnread {
  static readonly begins = /\bJourney\.start\(|\bKept\.journey\(/g;
  // A step's page or chapter read, the journey's pages, a tiny world's asked, a trace; or its steps read whole (a
  // copy of them, or a step itself, reads its page too), anything of them but their count.
  static readonly reads = new RegExp([/\.page\b|\.latest\b|\.chapter\b|pages: true/,
    /JOURNEY_TRACE|journeyTrace|\.taken\b(?!\.length)/].map(r => r.source).join('|'));
  static readonly read = /pages: 'read'/g;
  private static code(file: string): string { return Texts.read(file).replace(/^\s*\/\/.*$/gm, ''); }
  // The modules of test/support and the tools of src/cli a spec imports (a transcript, what happened, why), read for
  // their own reads of a page.
  private static helpers(file: string, text: string): string[] {
    return [...text.matchAll(/from '(\.[^']*(?:support|src\/cli)\/[^']*)'/g)].map(m => join(dirname(file), `${m[1]}.ts`))
      .filter(f => existsSync(f));
  }
  // Whether a spec begins a journey that keeps the pages it never reads: more journeys begun than begun to read.
  static keeps(file: string): boolean {
    const text = this.code(file), begun = text.match(this.begins)?.length ?? 0;
    if (!begun || begun <= (text.match(this.read)?.length ?? 0)) { return false; }
    return ![text, ...this.helpers(file, text).map(f => this.code(f))].some(t => this.reads.test(t));
  }
  static specs(): string[] {
    return [...new Glob('test/**/*.test.ts').scanSync('.')].filter(s => !s.startsWith('test/support/')).sort();
  }
  static list(): string[] { return this.specs().filter(s => this.keeps(s)); }
  static main(args: string[]): number {
    const list = this.list();
    if (args.includes('--list')) { console.log(list.join('\n')); }
    console.log(`${list.length} spec files begin a journey that keeps pages they never read`);
    return 0;
  }
}
if (import.meta.main) { process.exit(PagesUnread.main(process.argv.slice(2))); }
