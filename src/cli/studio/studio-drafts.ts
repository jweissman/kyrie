import { SourceLiterals, type LiteralForm, type SourceLiteral } from '../../frame/source-literals';
import type { StudioSources } from './studio-sources';

// An author's edit of one literal (Studio, OR-3820): which file, where its words stand in it, the words written there
// (was), the words drafted (words), and every version drafted between, which a running world may still hold.
export interface Draft {
  id: string; file: string; at: number; end: number; line: number; form: LiteralForm; was: string; words: string;
  versions: string[];
  // Written as Kyr is written, not as words: the string's text as it stands between its quotes (an IDE's edit), which
  // the guard reads as it reads the file (StudioGuard: a draft that no longer reads is refused).
  raw?: true; source?: string;
}
// Drafts, not writes (the brief's §2): every edit held as a patch over the source, applied in memory (the files' texts
// with their drafts in them, and the running world through StudioLive), never written by this class. A draft is of an
// authorable literal alone (Kyr, a template, a table): a TypeScript writer's words are read only. Its words stay on one
// line, and in a template or a table fill no hole the source does not fill (a {name} the generator has no value for).
export class StudioDrafts {
  private readonly held = new Map<string, Draft>();
  constructor(private readonly sources: StudioSources) {}
  get all(): Draft[] { return [...this.held.values()]; }
  get files(): string[] { return [...new Set(this.all.map(d => d.file))].sort(); }
  // A draft of the literal at `at` in a file, its words replaced; or why it is refused.
  draft(file: string, at: number, words: string, raw = false): Draft | { refused: string } {
    const literal = this.sources.index.literal(file, at);
    if (!literal) { return { refused: `no words begin at ${file}@${at}` }; }
    const why = StudioDrafts.refusal(literal, raw ? SourceLiterals.unescaped(words) : words);
    if (why) { return { refused: why }; }
    const id = `${file}@${at}`, had = this.held.get(id);
    const versions = had ? [...had.versions, had.words] : [literal.text];
    const said = raw ? SourceLiterals.unescaped(words) : words;
    if (!raw && words === literal.text) { this.held.delete(id); return { ...this.base(id, literal), words, versions }; }
    const draft: Draft = { ...this.base(id, literal), words: said, versions,
      ...raw ? { raw: true, source: words } : {} };
    this.held.set(id, draft);
    return draft;
  }
  private base(id: string, l: SourceLiteral): Omit<Draft, 'words' | 'versions'> {
    return { id, file: l.file, at: l.at, end: l.end, line: l.line, form: l.form, was: l.text };
  }
  static refusal(literal: SourceLiteral, words: string): string | undefined {
    if (literal.form === 'typescript') { return `${literal.file}:${literal.line} is a TypeScript writer's, read only`; }
    if (/[\n\r]/.test(words)) { return 'a line\'s words stay on one line'; }
    if (!words.trim()) { return 'a line cannot be drafted empty'; }
    const filled = new Set(literal.holes), added = SourceLiterals.holes(words).filter(h => !filled.has(h));
    // A Kyr module's braces may name what it declares ({owain}), which its lint holds it to; a generator's, only what
    // the generator fills.
    if (added.length && literal.form !== 'kyr') { return `the source fills ${[...filled].map(h => `{${h}}`).join(', ') || 'no hole'}, not {${added[0]}}`; }
    return undefined;
  }
  drop(id?: string): number {
    if (!id) { const n = this.held.size; this.held.clear(); return n; }
    return this.held.delete(id) ? 1 : 0;
  }
  // A file's text with its drafts in it (the source's own where it has none).
  text(file: string): string | undefined {
    const base = this.sources.read(file);
    if (base === undefined) { return undefined; }
    return StudioDrafts.applied(base, this.all.filter(d => d.file === file));
  }
  // Drafts laid into a text, from its end back so that each stands where it was found.
  static applied(text: string, drafts: Draft[]): string {
    let out = text;
    for (const d of [...drafts].sort((a, b) => b.at - a.at)) {
      out = `${out.slice(0, d.at)}${d.raw ? d.source : this.written(d.form, d.words)}${out.slice(d.end)}`;
    }
    return out;
  }
  // The words as the file writes them: escaped as a Kyr string, or as a JSON string.
  static written(form: LiteralForm, words: string): string {
    return form === 'table' ? JSON.stringify(words).slice(1, -1) : SourceLiterals.escaped(words);
  }
  // The drafts as a patch (git's unified form), each file's changed lines with three lines about them.
  patch(): string {
    return this.files.map(file => StudioDrafts.diff(file, this.sources.read(file) ?? '', this.text(file) ?? '')).join('');
  }
  static diff(file: string, before: string, after: string): string {
    const a = before.split('\n'), b = after.split('\n'), changed = a.flatMap((l, i) => l === b[i] ? [] : [i]);
    if (!changed.length) { return ''; }
    const hunks: [number, number][] = [];
    for (const i of changed) {
      const last = hunks.at(-1);
      if (last && i - 3 <= last[1] + 3) { last[1] = i; } else { hunks.push([i, i]); }
    }
    const out = [`diff --git a/${file} b/${file}`, `--- a/${file}`, `+++ b/${file}`];
    for (const [from, to] of hunks) {
      const lo = Math.max(0, from - 3), hi = Math.min(a.length - 1, to + 3), n = hi - lo + 1;
      out.push(`@@ -${lo + 1},${n} +${lo + 1},${n} @@`);
      for (let i = lo; i <= hi; i++) { out.push(...a[i] === b[i] ? [` ${a[i]}`] : [`-${a[i]}`, `+${b[i]}`]); }
    }
    return `${out.join('\n')}\n`;
  }
}
