#!/usr/bin/env bun
// The corpus's words against its budget (OR-9211; the owner, 21 December: "a global budget of half a million words is
// reasonable for now ... we should be able to improve the corpus we have"): the words an author wrote that a player
// can read, whole and by area (an adventure, a situation, a going-on, an opening, a kit, or data's top folder).
// The one count (OR-9584): every source is read as the compiler reads it. A scene script (.scene) or a person's file
// (.persona) is lowered to its Kyr by the compiler's own lowering (SceneModules: a work's scripts at once, its Kyr
// beside them, its wikilinks resolved; each declaration handed the compiler as a value read as its Kyr,
// DeclaredLines.text); a .kyr or a template (.kyrt) is read as written. Then the words of its Kyr's string literals are
// counted: the grammar's `string` (KyrCore.ohm: a quote to a quote on one line, escapes kept), never one within a `//`
// comment. So a scene's speech, its told lines and its choices' labels are counted, and its stage directions and
// effects, which lower to code, are not. A word is a token with a letter in it (CorpusCounts.words). A work's specs
// (`specs/`) are its tests, read by no player, and not counted; nor is a module's title, written at the head of each
// of its files. The world gate's `words` reads this count (scripts/quantity).
// The whole may only fall (ratchets.json: corpus.read) until it is within the budget; headroom is made by pruning and
// decomposing the stories that are not working into reusable situations and kits, never by deleting them (AGENTS.md).
// The first hour's words are no ceiling of their own (scripts/quality/bands.ts: reported).
// Re-pinned once (22 December, OR-9584), as a measure of its own: corpus.words (1,055,181) counted the quoted strings
// of data's Kyr alone, none of the 687 scene scripts and with the works' specs; the one count read 1,605,967, the
// scripts' 580,479 words counted in and the specs' 22,491 out. The budget is unchanged.
//   bun scripts/corpus-words.ts [--write] [--areas]
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Glob } from 'bun';
import { DeclaredLines, SceneModules } from 'kyr-lang';
import { CorpusReader } from './corpus-reader';
import { Ratchets } from './ratchet-ledger';

export interface CorpusCount { words: number; areas: Record<string, number>; files: Record<string, number> }
export class CorpusWords {
  static readonly budget = 500_000;
  static readonly grouped = new Set(['adventures', 'situations', 'goings-on', 'openings', 'kits']);
  // The words of every source under data/ (or the files given, read from root), whole, by area and by file.
  static async count(root = '.', files?: readonly string[]): Promise<CorpusCount> {
    const all = files ?? [...new Glob('data/**/*.{kyr,kyrt,scene,persona}').scanSync(root)]
      .filter(f => !f.split('/').includes('specs')).sort();
    const counted: Record<string, number> = {}, areas: Record<string, number> = {};
    for (const [, group] of this.works(all)) {
      const texts = await this.lowered(group, root);
      group.forEach((f, i) => { counted[f] = this.words(DeclaredLines.text(texts[i]!)); });
    }
    let words = 0;
    for (const [file, n] of Object.entries(counted)) {
      const area = this.area(file);
      areas[area] = (areas[area] ?? 0) + n;
      words += n;
    }
    return { words, areas, files: counted };
  }
  // Where a file's words are counted: its work (data/adventures/<id>) or data's top folder.
  static area(file: string): string {
    const parts = file.split('/');
    return this.grouped.has(parts[1]!) && parts.length > 3 ? `${parts[1]}/${parts[2]}` : parts[1] ?? file;
  }
  // The files by work, as a work's scripts are lowered: at once, its Kyr beside them.
  static works(files: readonly string[]): Map<string, string[]> {
    const out = new Map<string, string[]>();
    for (const f of files) {
      const parts = f.split('/'), key = this.grouped.has(parts[1]!) ? parts.slice(0, 3).join('/') : dirname(f);
      out.set(key, [...out.get(key) ?? [], f]);
    }
    return out;
  }
  // Each file's text as the compiler reads it: a work's scripts lowered to Kyr together, as its module reads them.
  static async lowered(files: readonly string[], root: string): Promise<string[]> {
    const texts = files.map(f => readFileSync(`${root}/${f}`, 'utf8'));
    if (!files.some(f => SceneModules.is(f))) { return texts; }
    try { return await SceneModules.lower(files, texts, new CorpusReader(root)); } catch (e) {
      throw new Error(`${dirname(files[0]!)}: its scripts do not lower, so its words cannot be counted`, { cause: e });
    }
  }
  // The words of a Kyr text's string literals (KyrCore.ohm's `string`), none within a `//` comment, nor a module's
  // header (its title, written again at the head of each of its files and of each script lowered).
  static readonly header = /^(\s*Module\s+[\w.]+\s+)"(?:[^"\\\n]|\\.)*"/gm;
  static words(kyr: string): number {
    return this.strings(kyr.replace(this.header, '$1')).reduce((n, s) => n + s.split(/\s+/).filter(w => /\p{L}/u.test(w)).length, 0);
  }
  static strings(kyr: string): string[] {
    const out: string[] = [];
    for (let i = 0; i < kyr.length; i++) {
      if (kyr[i] === '/' && kyr[i + 1] === '/') {
        while (i < kyr.length && kyr[i] !== '\n') { i++; }
      } else if (kyr[i] === '"') {
        let j = i + 1, text = '';
        while (j < kyr.length && kyr[j] !== '"' && kyr[j] !== '\n') {
          text += kyr[j] === '\\' ? kyr[++j] ?? '' : kyr[j];
          j++;
        }
        if (kyr[j] === '"') { out.push(text); }
        i = j;
      }
    }
    return out;
  }
  static async main(args: string[]): Promise<number> {
    const { words, areas } = await this.count(), kept = Ratchets.group('corpus').read;
    console.log(`corpus: ${words} words, the budget ${this.budget} (${words > this.budget ? `${words - this.budget} over`
      : 'within'}); kept ${kept ?? '—'}`);
    if (args.includes('--areas')) {
      for (const [a, n] of Object.entries(areas).sort((x, y) => y[1] - x[1]).slice(0, 30)) {
        console.log(`${String(n).padStart(8)}  ${a}`);
      }
    }
    if (args.includes('--write')) { Ratchets.update({ 'corpus.read': { direction: 'min', value: words } }); }
    return 0;
  }
}
if (import.meta.main) { process.exit(await CorpusWords.main(process.argv.slice(2))); }
