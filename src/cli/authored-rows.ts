// The rows of an author's file by the words in them: of a declaration's, those that say what was told, and of any, the
// ones that write a call. Compared by their words alone: a script's "MARA. One bell, nine pieces." is told
// "'One bell, nine pieces,' says Mara", and a template's blanks ({home}, {{t}_innkeeper}) are filled with any.
export class AuthoredRows {
  private static readonly blanks = /\$?\{(?:[^{}]|\{[^{}]*\})*\}/g;
  // Of the declaration that begins at a line (from 1), the lines whose words were told; the line it begins at, where
  // none of its own holds them (words made as they are told).
  static saying(rows: readonly string[], from: number, told: string): number[] {
    const words = ` ${this.words(told)} `, end = this.end(rows, from);
    const said = Array.from({ length: end - from + 1 }, (_, i) => from + i)
      .filter(n => this.said(rows[n - 1] ?? '').some(s => s.test(words)));
    return said.length ? said : [from];
  }
  // Whether a telling holds these words, whatever its quotes and marks.
  static tells(told: string, words: string): boolean {
    return ` ${this.words(told)} `.includes(` ${this.words(words)} `);
  }
  // Its last line: the one before the next thing written at its own depth.
  private static end(rows: readonly string[], from: number): number {
    const first = rows[from - 1] ?? '', scene = !/^\s*[A-Z][a-z]+ [\w{<]/.test(first);
    const depth = /^\s*/.exec(first)![0].length;
    const next = scene ? /^(?:---|> |(?!GREETS:)[A-Z]{3,}(?: |:))/ : new RegExp(`^(?:---|\\s{0,${depth}}[A-Z][a-z]+ )`);
    const at = rows.findIndex((r, i) => i >= from && next.test(r));
    return at < 0 ? rows.length : at;
  }
  // What a row says, a sentence at a time, each as what finds it in what was told: its strings, or a script's words.
  private static said(row: string): RegExp[] {
    const quoted = [...row.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(m => m[1]!);
    const kyr = /^\s*(?:[A-Z][a-z]+ |\w+ ).*"/.test(row) && !/^[A-Z' ]+\. /.test(row);
    return (kyr ? quoted : [row.replace(/^> (?:\[[^\]]*\] ?)*|^[A-Z][A-Z' ]+\. |^\s*>> ?/, '')])
      .flatMap(s => s.split(/(?<=[.!?]['"*]?)\s+/)).flatMap(s => this.finds(s));
  }
  private static finds(sentence: string): RegExp[] {
    const parts = sentence.split(this.blanks).map(p => this.words(p)), whole = parts.join(' ').trim();
    return whole.split(' ').length < 2 ? [] : [new RegExp(` ${parts.filter(Boolean).join(' (?:.+ )?')} `)];
  }
  private static words(text: string): string {
    return text.replace(/[‘’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();
  }
  // Where rows write a call as it is refused (state(cart, ditchd)), or, where none does, the one name refused: by line
  // and column from 1, a name's blanks filled with any.
  static writing(rows: readonly string[], call: string, name?: string): { line: number; column: number }[] {
    if (!call && !name) { return []; }
    const [, head = call, args = ''] = /^(\w+)\((.*)\)$/.exec(call) ?? [];
    const sought = args.split(/,\s*/).map(a => this.own(a));
    const calls = this.found(rows, new RegExp(`\\b${head}\\(([^()]*)\\)`, 'g'), m =>
      m[1]!.split(/,\s*/).every((a, i) => this.fills(a.trim(), sought[i] ?? '')));
    if (calls.length || !name) { return calls; }
    // The name as it stands; else one a blank is part of, and not a blank alone, which any name would fill.
    const names = /[\w{}!]*\w[\w{}!]*/g, exact = this.found(rows, names, m => m[0] === name || m[0] === this.own(name));
    return exact.length ? exact
      : this.found(rows, names, m => /\w/.test(m[0].replace(this.blanks, '')) && this.fills(m[0], this.own(name)));
  }
  private static own(id: string): string { return id.replace(/^\w+?__/, ''); }
  private static found(rows: readonly string[], of: RegExp, right: (m: RegExpMatchArray) => boolean) {
    return rows.flatMap((row, i) => /^\s*\/\//.test(row) ? [] : [...row.matchAll(of)].filter(right)
      .map(m => ({ line: i + 1, column: m.index! + 1 })));
  }
  private static fills(written: string, id: string): boolean {
    return new RegExp(`^${written.split(this.blanks).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\w*')}$`)
      .test(id);
  }
}
