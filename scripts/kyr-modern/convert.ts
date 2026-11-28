import { readFileSync, writeFileSync } from 'node:fs';
import type { Found } from './census';

// The census's ready latches written as the language says them now: a Rule's own latch as `once` (its conjunct,
// its assertion and its declaration gone, `once` after its condition), and a latch beside one the language keeps
// (a Rule written once, an Event) taken away whole. Each edit is made at the source's own offsets, the last first.
interface Edit { from: number; to: number; text: string; whole?: boolean }
export class KyrConvert {
  static edits(text: string, f: Found): Edit[] {
    const { rule, conjunct, assert } = f.edit!, list = rule.conjuncts, k = list.indexOf(conjunct);
    const out: Edit[] = [];
    if (list.length === 1) { out.push({ from: conjunct.from, to: conjunct.to, text: 'true' }); }
    else if (k === 0) { out.push({ from: conjunct.from, to: list[1]!.from, text: '' }); }
    else { out.push({ from: list[k - 1]!.to, to: conjunct.to, text: '' }); }
    if (f.kind === 'once') { out.push({ from: list[list.length - 1]!.to, to: list[list.length - 1]!.to, text: ' once' }); }
    out.push({ from: this.back(text, assert.from), to: assert.to, text: '' });
    return out;
  }
  // Back over the whitespace before a statement, so that it goes with the space that set it apart.
  private static back(text: string, at: number): number {
    let i = at;
    while (i > 0 && /[ \t\n]/.test(text[i - 1]!)) { i--; }
    return text[i - 1] === '{' || text[i - 1] === '.' ? i : at;
  }
  // A declaration alone on its line goes with its line; beside others, with the space after it.
  private static line(text: string, span: { from: number; to: number }): Edit {
    const start = text.lastIndexOf('\n', span.from - 1) + 1, end = text.indexOf('\n', span.to);
    const stop = end < 0 ? text.length : end;
    if (!text.slice(start, span.from).trim() && !text.slice(span.to, stop).trim()) {
      return { from: start, to: Math.min(text.length, stop + 1), text: '', whole: true };
    }
    let to = span.to;
    while (text[to] === ' ') { to++; }
    return { from: span.from, to, text: '' };
  }
  // A line an edit touched keeps no space at its end, and goes where nothing but space is left of it.
  private static readonly mark = '\u0000';
  private static tidy(text: string): string {
    return text.split('\n').flatMap(l => {
      if (!l.includes(this.mark)) { return [l]; }
      const kept = l.replaceAll(this.mark, '').trimEnd();
      return kept.trim() ? [kept] : [];
    }).join('\n');
  }
  // Every ready finding of the kinds asked for, written to its file; the files written.
  static apply(found: Found[], kinds: string[], root = '.'): string[] {
    const ready = found.filter(x => kinds.includes(x.kind) && !x.left && x.edit);
    const files = [...new Set(ready.flatMap(f => [f.file, ...f.edit!.relation ? [f.edit!.relation.file] : []]))];
    for (const file of files) {
      writeFileSync(`${root}/${file}`, this.written(file, readFileSync(`${root}/${file}`, 'utf8'), ready));
    }
    return files;
  }
  // A file's text with the findings written so: its own rules', and the declarations it holds of any.
  static written(file: string, source: string, found: Found[]): string {
    const ready = found.filter(f => !f.left && f.edit && f.kind !== 'pair');
    const edits = [...ready.filter(f => f.file === file).flatMap(f => this.edits(source, f)),
      ...ready.filter(f => f.edit!.relation?.file === file).map(f => this.line(source, f.edit!.relation!))]
      .sort((a, b) => b.from - a.from || b.to - a.to);
    let text = source;
    for (const [i, e] of edits.entries()) {
      const next = edits[i - 1];
      if (next && e.to > next.from) { throw new Error(`edits overlap at ${e.from}`); }
      text = text.slice(0, e.from) + e.text + (e.whole ? '' : this.mark) + text.slice(e.to);
    }
    return this.tidy(text);
  }
}
