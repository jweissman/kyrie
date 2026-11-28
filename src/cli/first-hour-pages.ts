// The game's own first hour as last recorded, for `kyrie stats` (the owner, 29 November: "lines and sentences-per-page
// counts … just last recorded values"): the pages the prose census kept of generated countries' first hours as the
// narrator told them (test/fixtures/prose/first-hour.json, written by scripts/prose-census.ts --fixture), each page's
// sentences counted as the page splits them. Read, never walked: the record's day is its last commit's.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Sentences } from '../presentation/sentences';
import { CorpusCounts } from './corpus-counts';

export class FirstHourPages {
  static readonly fixture = 'test/fixtures/prose/first-hour.json';
  static lines(root = join(import.meta.dir, '../..')): string[] {
    let pages: { page: string }[];
    try {
      pages = (JSON.parse(readFileSync(join(root, this.fixture), 'utf8')) as { pages: { page: string }[] }).pages;
    } catch { return ['The game\'s first hour: no record (scripts/prose-census.ts --fixture writes one)']; }
    const counts = pages.map(p => Sentences.split(p.page).length), words = pages.map(p => CorpusCounts.words(p.page));
    const worst = pages[counts.indexOf(Math.max(...counts))] as { page: string; at?: string } | undefined;
    return [`The game's first hour, as last recorded (${this.fixture}, ${this.day(root)})`,
      `  ${'pages told'.padEnd(52)} ${pages.length}`,
      `  ${'sentences a page, mean'.padEnd(52)} ${(this.sum(counts) / Math.max(1, pages.length)).toFixed(1)}`,
      `  ${'sentences a page, the worst'.padEnd(52)} ${Math.max(0, ...counts)}${worst?.at ? ` (${worst.at})` : ''}`,
      `  ${'words a page, mean'.padEnd(52)} ${(this.sum(words) / Math.max(1, pages.length)).toFixed(0)}`,
      `  ${'words a sentence, mean'.padEnd(52)} ${(this.sum(words) / Math.max(1, this.sum(counts))).toFixed(1)}`];
  }
  static sum(xs: number[]): number { return xs.reduce((a, b) => a + b, 0); }
  static day(root: string): string {
    try {
      return execSync(`git log -1 --format=%cs -- ${this.fixture}`, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] })
        .toString().trim() || 'undated';
    } catch { return 'undated'; }
  }
}
