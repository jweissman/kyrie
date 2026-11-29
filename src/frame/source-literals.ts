// The words a source file holds, each string where it is written (Studio's ground, OR-3820): a Kyr module's or a Kyr
// template's double-quoted strings, a table's string values (a JSON file's, keys left out), and a TypeScript writer's
// quoted strings of three words or more. Each with where its words begin and end in the file's text (inside the
// quotes), its line and column, its words unescaped, and its holes ({town}, ${name}): what a generator or a writer
// fills in. A Kyr comment (//), a template's own header lines (# and ---) and a TypeScript comment are passed over.
// Reads only the text it is given: no file is opened here.
export type LiteralForm = 'kyr' | 'template' | 'table' | 'typescript';
export interface SourceLiteral {
  file: string; at: number; end: number; line: number; column: number; text: string; holes: string[];
  form: LiteralForm;
}
export class SourceLiterals {
  static readonly hole = /\{([A-Za-z_][\w.]*)\}/g;
  static readonly writerHole = /\$\{[^}]*\}/g;
  // The form a file's words are of, by its name; none for a file that holds no words to author.
  static form(file: string): LiteralForm | undefined {
    if (file.endsWith('.kyrt')) { return 'template'; }
    if (file.endsWith('.kyr')) { return 'kyr'; }
    if (file.endsWith('.json')) { return 'table'; }
    if (/\.tsx?$/.test(file)) { return 'typescript'; }
    return undefined;
  }
  static of(file: string, text: string): SourceLiteral[] {
    const form = this.form(file);
    if (form === 'table') { return this.table(file, text); }
    if (form === 'typescript') { return this.writer(file, text); }
    return form ? this.kyr(file, text, form) : [];
  }
  // A Kyr text's strings: "…" on one line, \ escaping the next character; // to the line's end outside one.
  private static kyr(file: string, text: string, form: LiteralForm): SourceLiteral[] {
    const out: SourceLiteral[] = [], lines = this.lines(text);
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '/' && text[i + 1] === '/') { i = this.lineEnd(text, i); continue; }
      if (form === 'template' && (i === 0 || text[i - 1] === '\n') && (c === '#' || text.startsWith('---', i))) {
        i = this.lineEnd(text, i); continue;
      }
      if (c !== '"') { continue; }
      const end = this.closing(text, i + 1, '"');
      if (end < 0) { i = this.lineEnd(text, i); continue; }
      const raw = text.slice(i + 1, end);
      out.push({ file, at: i + 1, end, ...this.place(lines, i + 1), text: this.unescaped(raw), holes: this.holes(raw),
        form });
      i = end;
    }
    return out;
  }
  // A table's string values: every "…" not followed by a colon (a key), unescaped as JSON reads it.
  private static table(file: string, text: string): SourceLiteral[] {
    const out: SourceLiteral[] = [], lines = this.lines(text);
    for (let i = 0; i < text.length; i++) {
      if (text[i] !== '"') { continue; }
      const end = this.closing(text, i + 1, '"');
      if (end < 0) { break; }
      let next = end + 1;
      while (/\s/.test(text[next] ?? '')) { next++; }
      if (text[next] !== ':') {
        const words = this.json(text.slice(i, end + 1));
        if (words !== undefined && /\s/.test(words)) {
          out.push({ file, at: i + 1, end, ...this.place(lines, i + 1), text: words, holes: this.holes(words), form: 'table' });
        }
      }
      i = end;
    }
    return out;
  }
  // A writer's quoted words ('…', "…", `…` with ${…} its holes), of three words or more: what it may say.
  private static writer(file: string, text: string): SourceLiteral[] {
    const out: SourceLiteral[] = [], lines = this.lines(text);
    for (let i = 0; i < text.length; i++) {
      const c = text[i]!;
      if (c === '/' && text[i + 1] === '/') { i = this.lineEnd(text, i); continue; }
      if (c === '/' && text[i + 1] === '*') { i = Math.max(i, text.indexOf('*/', i + 2) + 1); continue; }
      if (c !== '\'' && c !== '"' && c !== '`') { continue; }
      const end = this.closing(text, i + 1, c);
      if (end < 0) { i = this.lineEnd(text, i); continue; }
      const raw = text.slice(i + 1, end);
      const words = c === '`' ? raw.replace(this.writerHole, '{}') : this.unescaped(raw);
      if (words.split(/\s+/).filter(Boolean).length >= 3) {
        out.push({ file, at: i + 1, end, ...this.place(lines, i + 1), text: words,
          holes: c === '`' ? [...raw.matchAll(this.writerHole)].map(m => m[0]) : [], form: 'typescript' });
      }
      i = end;
    }
    return out;
  }
  // Where a quoted string that opens before `from` closes, or -1 where the line ends first (a backquote's may run on).
  private static closing(text: string, from: number, quote: string): number {
    for (let i = from; i < text.length; i++) {
      const c = text[i];
      if (c === '\\') { i++; continue; }
      if (c === quote) { return i; }
      if (c === '\n' && quote !== '`') { return -1; }
    }
    return -1;
  }
  private static lineEnd(text: string, from: number): number {
    const n = text.indexOf('\n', from);
    return n < 0 ? text.length : n;
  }
  static unescaped(raw: string): string { return raw.replace(/\\(.)/g, '$1'); }
  // The words as a Kyr string writes them: \ before a quote and a backslash.
  static escaped(words: string): string { return words.replace(/[\\"]/g, m => `\\${m}`); }
  static holes(words: string): string[] { return [...words.matchAll(this.hole)].map(m => m[1]!); }
  private static json(token: string): string | undefined {
    try { return JSON.parse(token) as string; } catch { return undefined; }
  }
  // Where each of a text's lines begins, and the line and column of a place in it.
  private static lines(text: string): number[] {
    const starts = [0];
    for (let i = 0; i < text.length; i++) { if (text[i] === '\n') { starts.push(i + 1); } }
    return starts;
  }
  private static place(starts: number[], offset: number): { line: number; column: number } {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid]! <= offset) { lo = mid; } else { hi = mid - 1; }
    }
    return { line: lo + 1, column: offset - starts[lo]! + 1 };
  }
}
