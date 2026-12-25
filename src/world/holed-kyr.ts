import { DeclarationParses, Diagnostics, Grammars, ModuleParser, ParseCache, type DeclaredField, type Module,
  type Parts } from 'kyr-lang';
import { ElementDeclarations, type Hole, type HoledLine, type HoleType } from './element-declarations';
import { WrittenKyr } from './written-kyr';

// Kyr an author writes with typed holes ("{e}_scene", "{water}" in a string, "within {town}"), read once into the
// fields the parser makes of it, each hole kept where its value goes. What a hole may be is said by its type
// (HoleType), and a hole of no such name, or where its type cannot go, is refused at its own line, as is Kyr that does
// not read: each before any world is drawn. (ElementLowering makes the elements' declarations of the fields.)
// A declaration's field, each of its holes in it as "{name}" (a number's as { hole }), and its own lines.
export interface HoledField { line: number; field: string; value: unknown; lines: HoledLine[]; holes: Hole[] }

export class HoledKyr {
  private static readonly head = WrittenKyr.head('t', 't');
  private static readonly key = '\u0001holed kyr 1\u0000';
  // An escape, a quote, a comment, or a hole.
  static readonly token = /\\.|"|\/\/|\{(!?)(\w+)\}/g;
  private readonly holes: Hole[] = [];
  private readonly standing = new Map<string, string>();
  private readonly named = new Map<string, string>();
  private readonly written: string;
  // Every stand-in, once the lines have been read through.
  private stands?: RegExp;
  private constructor(private readonly file: string, private readonly lines: readonly HoledLine[]) {
    this.written = lines.map(l => l.text).join('\n');
  }
  // The declarations of a template's lines, in their order. (A file's first line is its heading, never one of them.)
  static read(file: string, lines: readonly HoledLine[]): HoledField[] {
    return new HoledKyr(file, lines).declarations();
  }

  // The lines read as one module at the lines they have in their file, each hole a stand-in as wide as it is, so that
  // where the grammar stops is where the author wrote it.
  private declarations(): HoledField[] {
    const rows = [HoledKyr.head];
    for (const l of this.lines) {
      while (rows.length < l.line) { rows.push(''); }
      rows[l.line - 1] = this.stood(l);
    }
    const text = [...rows, '}'].join('\n'), split = DeclarationParses.split(text);
    if (!split) { throw this.unread(text); }
    const at = split.chunks.map(c => ({ text: c.text, from: this.line(text, c.at),
      to: this.line(text, c.at + c.text.length) }));
    const shared = at.find((c, i) => c.from === at[i - 1]?.to);
    if (shared) { throw this.fault(shared.from, 'a declaration begins on a line of its own'); }
    const fields = this.fields(text, at);
    return at.map((c, i) => this.holed(fields[i]!, c));
  }
  private line(text: string, at: number): number { return text.slice(0, at).split('\n').length; }
  private fault(line: number, message: string): Error { return ElementDeclarations.fault(this.file, line, message); }
  // A line with its holes stood in for, each checked for its name and its place.
  private stood(l: HoledLine): string {
    let out = '', last = 0, quoted = false;
    for (const m of l.text.matchAll(HoledKyr.token)) {
      if (m[0] === '"') { quoted = !quoted; }
      if (m[0] === '//' && !quoted) { break; }
      if (m[2] === undefined) { continue; }
      const type = l.holes[m[2]], end = m.index + m[0].length;
      const joined = /[\w-]/.test(l.text[m.index - 1] ?? '') || /[\w-]/.test(l.text[end] ?? '');
      // Kyr's own name for one, in what is said: "{{merchant}}", "{{e}_told}".
      const called = quoted && type === 'id' && l.text[m.index - 1] === '{' && /^\w*\}/.test(l.text.slice(end));
      const wrong = m[1] ? 'puts Kyr in as it is, which has no type: say the hole by its name'
        : called ? undefined : this.wrong(l, type, quoted, joined);
      if (wrong || !type) { throw this.fault(l.line, `${m[0]} ${wrong ?? ''}`); }
      this.holes.push({ name: m[2], type, line: l.line, alone: !joined && !quoted });
      out += l.text.slice(last, m.index) + this.stand(m[0], type === 'number' && !quoted); last = end;
    }
    return out + l.text.slice(last);
  }
  private wrong(l: HoledLine, type: HoleType | undefined, quoted: boolean, joined: boolean): string | undefined {
    if (!type) { return `is no hole of ${l.of}: it has ${Object.keys(l.holes).map(h => `{${h}}`).join(', ')}`; }
    if (quoted) { return type === 'id' ? 'is an id, which nobody is told: a string has words' : undefined; }
    if (type === 'text') { return 'is words, which go in a string'; }
    return joined && type !== 'id' ? `is a ${type}, which is no part of a name` : undefined;
  }
  // What stands for a hole as the grammar reads it: a name or a number as wide, found nowhere in the lines.
  private stand(hole: string, number: boolean): string {
    const key = `${number ? '#' : ''}${hole}`, had = this.standing.get(key);
    if (had) { return had; }
    const taken = new Set([...this.named.keys()].map(s => s.slice(0, 3)));
    for (let i = 0; i < 36; i++) {
      const start = number ? `9${String(i).padStart(2, '0')}` : `q${i.toString(36)}z`;
      if (taken.has(start) || this.written.includes(start)) { continue; }
      const stand = start.padEnd(hole.length, number ? '0' : 'z');
      this.standing.set(key, stand); this.named.set(stand, hole);
      return stand;
    }
    throw new Error(`${this.file}: too many holes to tell apart`);
  }
  // What the grammar says of lines that are no Kyr, at the author's line, in the author's words.
  private unread(text: string): Error {
    return new Error(this.authored(Diagnostics.parse(new Error(Grammars.why(text)), this.file).message));
  }
  private authored(words: string): string {
    if (!this.named.size) { return words; }
    this.stands ??= new RegExp([...this.named.keys()].join('|'), 'g');
    return words.replace(this.stands, s => this.named.get(s)!);
  }
  // Each declaration's field, kept with the parses by the lines as they were read (ParseCache.store), or read alone.
  private fields(text: string, at: { text: string; from: number }[]): DeclaredField[] {
    const store = ParseCache.store;
    const kept = store?.get(HoledKyr.key + text) as unknown as { fields: DeclaredField[] } | undefined;
    if (kept) { return kept.fields; }
    const fields = at.map(c => {
      const match = ModuleParser.grammar.match(`${HoledKyr.head}\n${c.text}\n}`);
      if (match.failed()) { throw this.unread(text); }
      try {
        const [f] = (ModuleParser.semantics(match).parts() as Parts).fields;
        return { field: f!.field, value: f!.value } as DeclaredField;
      } catch (error) { throw this.fault(c.from, this.authored((error as Error).message)); }
    });
    store?.set(HoledKyr.key + text, { fields } as unknown as Module);
    return fields;
  }
  // A field with its holes named again; a staging's without where it was written, as a template's line is no line of
  // the country's (TemplateShapes.unplaced).
  private holed(f: DeclaredField, at: { from: number; to: number }): HoledField {
    const value = f.value as object;
    const placed = (f.field as string) === 'stage'
      ? Object.fromEntries(Object.entries(value).filter(([k]) => k !== 'span' && k !== 'written')) : value;
    const named = this.renamed(placed), holes = this.within(this.holes, at), said = JSON.stringify(named);
    const lost = holes.find(h => !said.includes(`{${h.name}}`) && !said.includes(`{"hole":"${h.name}"}`));
    if (lost) { throw this.fault(lost.line, `{${lost.name}} is not kept by what is read here: no hole goes there`); }
    return { line: at.from, field: f.field, value: named, lines: this.within(this.lines, at), holes };
  }
  private within<T extends { line: number }>(all: readonly T[], at: { from: number; to: number }): T[] {
    return all.filter(x => x.line >= at.from && x.line <= at.to);
  }
  private renamed(v: unknown): unknown {
    if (typeof v === 'string') { return this.authored(v); }
    if (typeof v === 'number') { const hole = this.named.get(String(v)); return hole ? { hole: hole.slice(1, -1) } : v; }
    if (Array.isArray(v)) { return v.map(x => this.renamed(x)); }
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, this.renamed(x)])) : v;
  }
}
