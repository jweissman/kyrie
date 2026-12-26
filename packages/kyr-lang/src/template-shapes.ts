import type { Module } from './module';
import type { StagingSpec } from './stagings';
import type { Field } from './module-made';
import { DeclarationParses, type Parts } from './declaration-parses';
import { ModuleParser } from './module-parser';
import { KyrText } from './kyr-text';
import { ParseCache } from './parse-cache';

// A template's Kyr read once and filled as values (AX-04's next step, OR-1900; doc/architecture/mission-22/
// generated-ir.md): the lines a generator fills from a template (data/generation/**/*.kyrt: "{w}_hall", "{town}" in a
// string), each placeholder made a hole, and the declarations of those
// lines parsed once for the holes (kept in the process and with the parses: ParseCache.store), not once for each
// place the template is written for. Each use fills the holes of each declaration's field with its values, the field
// its filled text would have parsed to: test/generated-ir holds the two to one module and one game.
// A hole stands for its value where the value goes into a string (any words: a brace escaped there is the brace the
// string keeps, KyrText.brace), where it is a name or part of one (letters, digits and "_"), or where it is a whole
// number; a piece of Kyr put in as it is that is one whole string ("{!ask}") stands for its words as a value in a
// string does (where its declaration is then filled whole); anything else is put in as its text, which the holed
// lines then hold as the filled ones do. A declaration
// whose field does not hold every hole in its lines is written as its text, as is every declaration that is read
// with the module's other fields rather than declared alone (an ending, a situation's place in its file).
// together: read with the module's other fields, never filled from its holes, however its lines are read.
export interface Held { from: number; to: number; field?: Field; together?: true }
interface Mark { fill: string; number: boolean }
interface Holed { lines: string[]; marks: Mark[]; used: Set<number>[] }
export class TemplateShapes {
  // What the holes are read past: an escape (before a placeholder or not), a quote, a comment, a placeholder.
  private static readonly token = /\\(?:(\{(!?)([a-z]+)\})|[\s\S]?)|"|\/\/|\{(!?)([a-z]+)\}/g;
  private static readonly mark = /qz(\d+)zq/g;
  private static readonly numbered = /90909(\d{4})/g;
  private static readonly base = 909090000;
  private static readonly key = '\u0001template shapes 8\u0000';
  // Of each holed text, its declarations, by their lines; null where its lines are not each a declaration's own.
  static readonly known = new Map<string, Held[] | null>();
  static readonly most = 20000;
  // How many declarations were filled from their holes (what test/generated-ir reads).
  static fills = 0;
  // Read with the module's fields (Endings.rank, DeclarationParses.placedAt): never declared alone. (A relation is
  // declared alone, as a scene's are: a fault in its types is said by its generator, as every value's is, not by its
  // line's column; and a module's own kind, declared with the catalog where its line was: DeclaredValues.kinds.)
  private static readonly together = new Set(['ending', 'situation']);
  // The declarations of lines filled from a template with these values, each over its lines (from, to), with its
  // field where it is filled from its holes; none where the lines are not each a declaration's own.
  // A piece put in as it is that is one whole string ("{!ask}") is read as a value in a string is, its words a hole;
  // where a declaration so read is not filled whole (a hazard's effect is read from its words), as its text.
  // Read plain again only where it can fill what the worded reading did not: a declaration read with the module's
  // fields (together) is filled by neither, and each other is read plain on its own lines, never its section whole (a
  // section's plain text holds its values' words, a world's own, which no other world's reading had kept: some 350
  // of a fresh s0's 420 sections had been read twice, most for a Relation or a Kind alone, 3 December).
  static declared(lines: readonly string[], values: Record<string, string>): Held[] | undefined {
    const worded = this.made(lines, values, true);
    const held = worded ? this.grouped(worded).flatMap(g => g.every(h => h.field) || g.some(h => h.together) ? g
      : this.alone(lines, values, g) ?? g) : this.made(lines, values, false);
    this.fills += held?.filter(h => h.field).length ?? 0;
    return held;
  }
  // The declarations held by the lines they share (several on one line: `Relation a(group). Relation b(group).`), in
  // their order; each alone where it has lines of its own.
  static grouped(held: readonly Held[]): Held[][] {
    const groups: Held[][] = [];
    for (const h of held) {
      const last = groups.at(-1);
      if (last && h.from <= Math.max(...last.map(x => x.to))) { last.push(h); } else { groups.push([h]); }
    }
    return groups;
  }
  // The lines of declarations (one, or several sharing lines) read plain, their fields where they are those
  // declarations filled whole.
  private static alone(lines: readonly string[], values: Record<string, string>, g: Held[]): Held[] | undefined {
    const from = g[0]!.from, to = Math.max(...g.map(h => h.to));
    const read = this.made(lines.slice(from, to + 1), values, false);
    return read?.length === g.length && read.every(r => r.field)
      ? g.map((h, i) => ({ from: h.from, to: h.to, field: read[i]!.field! })) : undefined;
  }
  // Each declaration's field filled from the holes where its lines' holes are all of those it holds: a group of
  // declarations that share lines is filled together, or none of it.
  private static made(lines: readonly string[], values: Record<string, string>, worded: boolean): Held[] | undefined {
    const holed = this.holed(lines, values, worded);
    if (!holed) { return undefined; }
    const shape = this.shape(holed.lines);
    if (!shape) { return undefined; }
    return this.grouped(shape).flatMap(g => {
      const used = new Set<number>();
      const fields = g.map(h => h.field ? this.walk(h.field, holed.marks, used) as Field : undefined);
      const from = g[0]!.from, to = Math.max(...g.map(h => h.to));
      const wanted = new Set(holed.used.slice(from, to + 1).flatMap(u => [...u]));
      const whole = fields.every(f => f) && used.size === wanted.size && [...used].every(i => wanted.has(i));
      return g.map((h, i) => whole ? { from: h.from, to: h.to, field: fields[i]! }
        : { from: h.from, to: h.to, ...h.together ? { together: true as const } : {} });
    });
  }
  // The lines with their holes marked: a value as a mark (the same mark for the same value), or as its text.
  private static holed(lines: readonly string[], values: Record<string, string>, worded: boolean): Holed | undefined {
    const marks: Mark[] = [], index = new Map<string, number>(), used: Set<number>[] = [];
    const out: string[] = [];
    for (const line of lines) {
      if (/qz\d+zq|90909/.test(line)) { return undefined; }
      const u = new Set<number>(), made = this.line({ line, values, worded }, (fill, number) => {
        const k = `${number ? '#' : '"'}${fill}`;
        let i = index.get(k);
        if (i === undefined) { i = marks.push({ fill, number }) - 1; index.set(k, i); }
        u.add(i);
        return number ? String(this.base + i) : `qz${i}zq`;
      });
      if (made === undefined) { return undefined; }
      out.push(made); used.push(u);
    }
    return { lines: out, marks, used };
  }
  // One line with its placeholders as holes or text (KyrTemplates.fill's placeholders: "{name}", "{!name}" as it is).
  private static line({ line, values, worded }: { line: string; values: Record<string, string>; worded: boolean },
    hole: (fill: string, number: boolean) => string): string | undefined {
    let out = '', quoted = false, last = 0;
    const token = this.token;
    token.lastIndex = 0;
    for (let m = token.exec(line); m; m = token.exec(line)) {
      out += line.slice(last, m.index); last = token.lastIndex;
      const t = m[0];
      if (t === '"') { quoted = !quoted; out += t; continue; }
      if (t === '//') {
        if (!quoted) { return out + line.slice(m.index); }
        out += t; continue;
      }
      if (t[0] === '\\') {
        const v = m[1] !== undefined ? values[m[3]!] : undefined;
        // Outside a string a backslash is only itself; in one, an escape, and an escape before a placeholder escapes
        // the value's first character, as the filled text has it.
        if (!quoted) { out += '\\'; last = token.lastIndex = m.index + 1; continue; }
        if (typeof v === 'string') {
          if (m[2]) { return undefined; }
          out += `\\${this.escaped(v)}`; continue;
        }
        out += t; continue;
      }
      const v = values[m[5]!];
      if (typeof v !== 'string') { out += t; continue; }
      if (/qz\d+zq|90909/.test(v)) { return undefined; }
      if (m[4] && worded && !quoted && this.literal.test(v)) { out += `"${hole(JSON.parse(v) as string, false)}"`; continue; }
      if (m[4]) {
        out += worded && !quoted ? this.piece(v, [out.at(-1) ?? '', line[last] ?? ''], hole) : v;
        quoted = this.quoting(v, quoted); continue;
      }
      const beside: [string, string] = [out.at(-1) ?? '', line[last] ?? ''], put = this.put(v, quoted, beside, hole);
      // Nothing of it a hole, and nothing in it to escape: a piece of Kyr, for all it is not put in as one.
      out += worded && !quoted && put === v ? this.piece(v, beside, hole) : put;
    }
    return out + line.slice(last);
  }
  // A piece of Kyr put in as it is ("{!when}": a condition a generator wrote), outside a string and read worded: its
  // strings' words and the ids in it that are a world's (a name with "_" or a digit in it, which no word of Kyr's own
  // has: "gate_calamy", "s3_merchant") made holes, so that one reading of the declaration serves every world (OR-1138:
  // some 220 declarations of each new world had been read by the grammar for the ids in such pieces alone). Its
  // numbers stay as they are (a length of time is read into minutes, and would not be found again), as does a piece
  // with anything in it that this does not know.
  private static piece(v: string, beside: [string, string], hole: (fill: string, number: boolean) => string): string {
    const parts = v.match(this.pieces) ?? [];
    if (parts.some(t => t === '"' || t === '\\' || t === '//')) { return v; }
    return parts.map((t, i) => {
      const before = parts[i - 1]?.at(-1) ?? beside[0], after = parts[i + 1]?.[0] ?? beside[1];
      if (t[0] === '"') { return `"${hole(JSON.parse(t) as string, false)}"`; }
      if (/[\w?.-]/.test(before) || /\w/.test(after)) { return t; }
      return /^[A-Za-z]\w*[_\d]\w*$/.test(t) ? hole(t, false) : t;
    }).join('');
  }
  private static readonly pieces = /"(?:[^"\\\n\r]|\\["\\])*"|\/\/|\w+|[\s\S]/g;
  // A value where its placeholder is: in a string, a hole for its words; outside one, a hole for a name or a part of
  // one (beside: the characters either side) or for a whole number; else its text, as KyrTemplates.fill puts it.
  private static put(v: string, quoted: boolean, beside: [string, string],
    hole: (fill: string, number: boolean) => string): string {
    if (quoted) {
      return /[\n\r]/.test(v) ? this.escaped(v)
        : hole(v.replace(/\{/g, KyrText.brace[0]).replace(/\}/g, KyrText.brace[1]), false);
    }
    const joined = /\w/.test(beside[0]), next = /\w/.test(beside[1]);
    if (joined || next) {
      return /^\w+$/.test(v) && (joined || /^[A-Za-z_]/.test(v)) ? hole(v, false) : this.escaped(v);
    }
    return /^[A-Za-z_]\w*$/.test(v) ? hole(v, false) : /^\d{1,9}$/.test(v) ? hole(v, true) : this.escaped(v);
  }
  private static escaped(v: string): string { return v.replace(/["\\{}]/g, '\\$&'); }
  // One Kyr string whose only escapes are a quote's and a backslash's, which Kyr reads as JSON does.
  private static readonly literal = /^"(?:[^"\\\n\r]|\\["\\])*"$/;
  // Whether a string is open after a piece of Kyr put in as it is.
  private static quoting(piece: string, quoted: boolean): boolean {
    for (let i = 0; i < piece.length; i++) {
      if (quoted && piece[i] === '\\') { i++; continue; }
      if (piece[i] === '"') { quoted = !quoted; }
    }
    return quoted;
  }
  // The holed lines' declarations, read once: from the process, the store, or parsed.
  private static shape(lines: string[]): Held[] | null {
    const text = lines.join('\n'), known = this.known.get(text);
    if (known !== undefined) { return known; }
    const stored = ParseCache.store?.get(this.key + text) as unknown as { held: Held[] | null } | undefined;
    const shape = stored ? stored.held : this.parsed(lines);
    if (this.known.size >= this.most) { this.known.delete(this.known.keys().next().value!); }
    this.known.set(text, shape);
    if (!stored) { ParseCache.store?.set(this.key + text, { held: shape } as unknown as Module); }
    return shape;
  }
  // Each declaration of the lines over lines of its own, and its field, parsed with the holes in it.
  private static parsed(lines: string[]): Held[] | null {
    const head = 'Module t "t" {', split = DeclarationParses.split(`${head}\n${lines.join('\n')}\n}`);
    if (!split) { return null; }
    const held = this.spans(lines, head.length + 1, split.chunks);
    if (!held) { return null; }
    const fields = this.fields(split.head, split.chunks.map(c => c.text));
    held.forEach((h, i) => {
      const f = this.unplaced(fields[i]);
      if (f && !this.together.has(f.field) && !this.spanned(f)) {
        h.field = { field: f.field, value: f.value };
      } else if (f) { h.together = true; }
    });
    return held;
  }
  // The lines each declaration is on (where the first line begins: start), each declaration beginning on the line after
  // the last one's (or on its last line, several to a line) and the last ending on the last line; none where they do
  // not.
  private static spans(lines: string[], start: number, chunks: { text: string; at: number }[]): Held[] | undefined {
    const starts: number[] = [], held: Held[] = [];
    let at = start, line = 0;
    for (const l of lines) { starts.push(at); at += l.length + 1; }
    for (const c of chunks) {
      const from = this.on(starts, line, c.at), to = this.on(starts, from, c.at + c.text.length - 1);
      // On the line after the last declaration's, or on its last line with it (several to a line).
      const last = held.at(-1)?.to ?? -1;
      if (from !== last + 1 && !(held.length && from === last)) { return undefined; }
      held.push({ from, to }); line = to;
    }
    return (held.at(-1)?.to ?? -1) === lines.length - 1 ? held : undefined;
  }
  // The line a character is on, looking on from a line it is not before.
  private static on(starts: number[], line: number, p: number): number {
    while (line + 1 < starts.length && starts[line + 1]! <= p) { line++; }
    return line;
  }
  // A declaration that keeps where it was written (a riddle's span, for its semantic record) is read where it is: its
  // holed reading would keep the line and column of the template's text.
  // But a staging's (its line, and each name it binds where it was written: optional, for a line an author wrote): a
  // template's line is no line of the country's, so it is filled without them, its place and roles in its own fields.
  private static unplaced(f: Field | undefined): Field | undefined {
    if (f?.field !== 'stage') { return f; }
    const value = { ...f.value as object } as Partial<StagingSpec>;
    delete value.span; delete value.written;
    return { field: 'stage', value };
  }
  private static spanned(f: Field): boolean { return /"span":\{"line":/.test(JSON.stringify(f.value)); }
  // The declarations' fields, each by its own holed text with its holes numbered from the first (canon): kept in the
  // process and with the parses, so that a section unknown whole reads only the declarations no section had (a
  // section's holes are numbered by which of its values are alike, and its pieces put in as they are vary it: a fresh
  // s0 had read some 340 sections whole, most of their declarations known by every world, 3 December). Those not kept
  // are read together, or each alone where together they are not: none for one not read.
  private static fields(head: string, texts: string[]): (Field | undefined)[] {
    const canons = texts.map(t => this.canon(t)), found = canons.map(c => this.declaration(c.text));
    const missing = found.flatMap((f, i) => f === undefined ? [i] : []);
    if (missing.length) {
      const wanted = missing.map(i => canons[i]!.text);
      const read = this.read(head, wanted) ?? wanted.map(t => this.read(head, [t])?.[0]);
      missing.forEach((i, j) => { found[i] = read[j] ?? null; this.keep(canons[i]!.text, found[i]!); });
    }
    return found.map((f, i) => f ? this.renumbered(f, canons[i]!.back) as Field : undefined);
  }
  private static readonly declarationKey = '\u0001template declaration 1\u0000';
  // Of each declaration's holed text in canon, its field; null where it was not read.
  static readonly declarations = new Map<string, Field | null>();
  private static declaration(text: string): Field | null | undefined {
    const known = this.declarations.get(text);
    if (known !== undefined) { return known; }
    const stored = ParseCache.store?.get(this.declarationKey + text) as unknown as { field: Field | null } | undefined;
    if (stored) { this.remember(text, stored.field); }
    return stored?.field;
  }
  private static keep(text: string, field: Field | null): void {
    this.remember(text, field);
    ParseCache.store?.set(this.declarationKey + text, { field } as unknown as Module);
  }
  private static remember(text: string, field: Field | null): void {
    if (this.declarations.size >= this.most) { this.declarations.delete(this.declarations.keys().next().value!); }
    this.declarations.set(text, field);
  }
  // A declaration's holed text with its holes numbered from the first, as they come; back: each one's own number.
  private static canon(text: string): { text: string; back: number[] } {
    const back: number[] = [], index = new Map<string, number>();
    const made = text.replace(this.either, (whole, word: string | undefined, number: string | undefined) => {
      const key = word !== undefined ? `"${word}` : `#${number}`, i = index.get(key) ?? back.length;
      if (i === back.length) { index.set(key, i); back.push(Number(word ?? number)); }
      return word !== undefined ? `qz${i}zq` : String(this.base + i);
    });
    return { text: made, back };
  }
  private static readonly either = /qz(\d+)zq|90909(\d{4})/g;
  // A field read in canon with each hole given its own number again (canon's back).
  private static renumbered(v: unknown, back: readonly number[]): unknown {
    if (typeof v === 'string') {
      return v.includes('qz') || v.includes('90909') ? v.replace(this.either, (whole, word: string | undefined,
        number: string | undefined) => word !== undefined ? `qz${back[+word] ?? word}zq`
        : String(this.base + (back[+number!] ?? +number!))) : v;
    }
    if (typeof v === 'number') {
      const i = v - this.base;
      return Number.isInteger(i) && i >= 0 && i < back.length ? this.base + back[i]! : v;
    }
    if (Array.isArray(v)) { return v.map(x => this.renumbered(x, back)); }
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const k in v) {
        out[this.renumbered(k, back) as string] = this.renumbered((v as Record<string, unknown>)[k], back);
      }
      return out;
    }
    return v;
  }
  private static read(head: string, texts: string[]): Field[] | undefined {
    try {
      const match = ModuleParser.grammar.match(`${head}\n${texts.join('\n')}\n}`);
      if (match.failed()) { return undefined; }
      const parts = ModuleParser.semantics(match).parts() as Parts;
      return parts.sources.length === texts.length && parts.sources.every((s, j) => s === texts[j])
        ? parts.fields as Field[] : undefined;
    } catch { return undefined; }
  }
  // A part of a field copied, each hole in its strings, keys and numbers put back as its value (and noted used).
  private static walk(v: unknown, marks: readonly Mark[], used: Set<number>): unknown {
    if (typeof v === 'string') { return this.filled(v, marks, used); }
    if (typeof v === 'number') {
      const i = v - this.base, m = marks[i];
      if (Number.isInteger(i) && m?.number) { used.add(i); return Number(m.fill); }
      return v;
    }
    if (Array.isArray(v)) { return v.map(x => this.walk(x, marks, used)); }
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const k in v) {
        out[this.filled(k, marks, used)] = this.walk((v as Record<string, unknown>)[k], marks, used);
      }
      return out;
    }
    return v;
  }
  private static filled(s: string, marks: readonly Mark[], used: Set<number>): string {
    if (s.includes('qz')) {
      s = s.replace(this.mark, (whole, i: string) => {
        const m = marks[+i];
        if (!m || m.number) { return whole; }
        used.add(+i); return m.fill;
      });
    }
    if (s.includes('90909')) {
      s = s.replace(this.numbered, (whole, i: string) => {
        const m = marks[+i];
        if (!m?.number) { return whole; }
        used.add(+i); return m.fill;
      });
    }
    return s;
  }
}
