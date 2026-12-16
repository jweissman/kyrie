#!/usr/bin/env bun
// The corpus's words against its budget (OR-9211; the owner, 21 December: "a global budget of half a million words is
// reasonable for now ... we should be able to improve the corpus we have"): the words an author wrote that a player can
// read, counted as the words of every quoted string in data's Kyr (data/**/*.kyr, *.kyrt), whole and by area (an
// adventure, a situation, a going-on, an opening, or data's top folder). The whole may only fall (ratchets.json:
// corpus.words) until it is within the budget; headroom is made by pruning and decomposing the stories that are not
// working into reusable situations and kits, never by deleting them (AGENTS.md). The first hour's words are no ceiling
// of their own (scripts/quality/bands.ts: reported).
//   bun scripts/corpus-words.ts [--write] [--areas]
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Ratchets } from './ratchet-ledger';

export class CorpusWords {
  static readonly budget = 500_000;
  static readonly quoted = /"((?:[^"\\]|\\.)*)"/g;
  static readonly grouped = new Set(['adventures', 'situations', 'goings-on', 'openings']);
  static count(root = '.'): { words: number; areas: Record<string, number> } {
    const areas: Record<string, number> = {};
    let words = 0;
    for (const file of [...new Glob('data/**/*.{kyr,kyrt}').scanSync(root)].sort()) {
      const text = readFileSync(`${root}/${file}`, 'utf8');
      const n = [...text.matchAll(this.quoted)].reduce((sum, m) => sum + m[1]!.split(/\s+/).filter(Boolean).length, 0);
      const parts = file.split('/'), area = this.grouped.has(parts[1]!) ? `${parts[1]}/${parts[2]}` : parts[1]!;
      areas[area] = (areas[area] ?? 0) + n;
      words += n;
    }
    return { words, areas };
  }
  static main(args: string[]): number {
    const { words, areas } = this.count(), kept = Ratchets.group('corpus').words;
    console.log(`corpus: ${words} words, the budget ${this.budget} (${words > this.budget ? `${words - this.budget} over`
      : 'within'}); kept ${kept ?? '—'}`);
    if (args.includes('--areas')) {
      for (const [a, n] of Object.entries(areas).sort((x, y) => y[1] - x[1]).slice(0, 30)) {
        console.log(`${String(n).padStart(8)}  ${a}`);
      }
    }
    if (args.includes('--write')) { Ratchets.update({ 'corpus.words': { direction: 'min', value: words } }); }
    return 0;
  }
}
if (import.meta.main) { process.exit(CorpusWords.main(process.argv.slice(2))); }
