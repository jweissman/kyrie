#!/usr/bin/env bun
// No circumlocution in a row's words (the owner, 30 November, night: "We should avoid this quasi-mysterious
// circumlocutory style 'what is X', 'what grows there' etc. Just say 'the local plants' or better yet, something
// actually specific and meaningful. I've been tempted in the past to forbid question-words outside of literal
// questions to the player"). Every authored label under data/ (a Topic's, an Action's and a Change's words in the Kyr,
// a table's label and act in the JSON) read for a question-word (what, where, who, how, which, why, when) that is
// not in a literal question the player asks: one is literal where an asking comes before it ("Ask where the mill is",
// "{{dealer}} asks what brings you"); "Say you have come for what grows there" is not. Each is a breach. The first
// hour's (the origins, the generation templates, the voice tables) are rewritten to the specific thing; the rest are
// held by a ratchet that may only fall (test/small/label-lint).
//   bun scripts/label-lint.ts [--first-hour] [--show=40]
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

export interface Circumlocution { file: string; line: number; label: string; word: string }
export class LabelLint {
  static readonly firstHour = /^data\/(origins|generation|voice)\//;
  static readonly asking = /\b(ask|asks|asked|asking|wonder|wonders|enquire|inquire|inquires|enquires)\b/i;
  static readonly question = /\b(what|where|who|how|which|why|when)\b/i;
  // The question-word said outside a literal question, where there is one.
  static breach(label: string): string | undefined {
    const m = this.question.exec(label);
    // Words the player says in their own voice (a reply in quotes) are said as they would be said.
    if (!m || label.trim().endsWith('?') || /^['‘"“]/.test(label.trim())) { return undefined; }
    return this.asking.test(label.slice(0, m.index)) ? undefined : m[1]!.toLowerCase();
  }
  // A Topic's, an Action's, a Change's words: the first quoted string of its line.
  private static readonly kyrLabel = /^\s*(?:Topic \S+ with \S+|Action \S+?(?:\([^)]*\))?|Change \S+) "([^"]*)"/;
  static kyr(file: string): { line: number; label: string }[] {
    return readFileSync(file, 'utf8').split('\n').flatMap((row, i) => {
      const m = this.kyrLabel.exec(row);
      return m ? [{ line: i + 1, label: m[1]! }] : [];
    });
  }
  static json(file: string): { line: number; label: string }[] {
    const out: { line: number; label: string }[] = [];
    readFileSync(file, 'utf8').split('\n').forEach((row, i) => {
      for (const m of row.matchAll(/"(?:label|act)": "((?:[^"\\]|\\.)*)"/g)) {
        out.push({ line: i + 1, label: m[1]! });
      }
    });
    return out;
  }
  static files(firstHour = false): string[] {
    return [...new Glob('data/**/*.{kyr,kyrt,json}').scanSync('.')].filter(f => !firstHour || this.firstHour.test(f))
      .sort();
  }
  static read(firstHour = false): Circumlocution[] {
    return this.files(firstHour).flatMap(file => (file.endsWith('.json') ? this.json(file) : this.kyr(file))
      .flatMap(({ line, label }) => {
        const word = this.breach(label);
        return word ? [{ file, line, label, word }] : [];
      }));
  }
  static main(args: string[]): number {
    const show = Number(args.find(a => a.startsWith('--show='))?.slice(7) ?? 40);
    const all = this.read(args.includes('--first-hour'));
    for (const c of all.slice(0, show)) { console.log(`${c.file}:${c.line}  [${c.word}] ${c.label}`); }
    const first = all.filter(c => this.firstHour.test(c.file)).length;
    console.log(`${all.length} labels with a question-word outside a literal question; ${first} of them the first hour's`);
    return 0;
  }
}
if (import.meta.main) { process.exit(LabelLint.main(process.argv.slice(2))); }
