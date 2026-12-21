import * as ohm from 'ohm-js';
import mercy from './Mercy.recipe.json';
import { Grammars } from './grammars';
import { ModuleParser } from './module-parser';
import { TextHash } from './text-hash';
import type { Parts } from './declaration-parses';
import type { MacroArgument, MacroExpansion, MacroLibrary, MacroUse } from './vocabulary';

// Mercy's macros (OR-2461's second proving case;
// packages/kyr-lang/doc/design/direction-2026-11-29-mercy.md (archived: docs-prune-2026-12-28)): a shape
// of World Kyr written once with typed holes, used by name from World (`Use`; MacroUses), and expanded into World's
// declarations before the module is made, so that the compiler sees only World Kyr. Mercy reads a macro's name, its
// holes and where its body begins and ends; the body is World's, read by World once filled: Macro voice(place: place,
// calling: calling, words: string, also: Predicate?) { Rule $ at place when memberOf(?m, party) and hasCalling(?m,
// calling) and awake(?m) and at(party, place)[ and also] once says words { } } - Typed holes. Each argument is checked
// against its hole at the use's line: words for a string, a figure for an integer, a condition for a Predicate, a name
// for any other type (a place, a calling, a Relation: checked by what it is used as once expanded, as any name in World
// is). A hole is filled by what the use's argument was read as, never by text pasted across a boundary: a condition is
// filled in parentheses, so it binds as it was written. - Optional holes (`?`), given by name at the use (`also:
// day(clock) >= 7`): a part of the body in brackets that names one is written only where every hole it names is given.
// - Hygiene. The names the body declares are made from the use's id (`$` is the id, `$x` is <id>_x), so two uses never
// share one and a replay by semantic id names the use. A variable the body binds (`?m`) is the macro's to give its
// holes: the voice's words say `{?m}`, the member the body found. - Checked where it is defined: each body, filled with
// a value of each hole's type (and its optional parts written and not), must read as World's declarations, or the
// library says so at the macro's line.
type Node = ohm.Node;
interface Hole { name: string; type: string; optional: boolean }
interface Definition { name: string; holes: Hole[]; body: string; line: number }
type Fields = MacroExpansion['fields'];
export class MercyMacros implements MacroLibrary {
  private static made?: { grammar: ohm.Grammar; semantics: ohm.Semantics };
  private static get mercy() {
    if (this.made) { return this.made; }
    const grammar = (ohm as unknown as { makeRecipe(recipe: unknown): ohm.Grammar }).makeRecipe(mercy);
    const semantics = grammar.createSemantics().addOperation<unknown>('value', {
      MacroText: MercyMacros.all, MacroDefinition: MercyMacros.definition, MacroHoles: MercyMacros.holes,
      MacroHole: MercyMacros.hole });
    return this.made = { grammar, semantics };
  }
  private static value(this: void, n: Node): unknown { return (n as Node & { value(): unknown }).value(); }
  private static all(this: void, d: Node): unknown[] { return d.children.map(MercyMacros.value); }
  private static holes(this: void, _open: Node, holes: Node, _close: Node): unknown[] {
    return holes.asIteration().children.map(MercyMacros.value);
  }
  private static definition(this: void, word: Node, name: Node, holes: Node, body: Node): Definition {
    return { name: name.sourceString, holes: MercyMacros.value(holes) as Hole[],
      body: body.sourceString.slice(1, -1), line: word.source.getLineAndColumn().lineNum };
  }
  private static hole(this: void, name: Node, _colon: Node, type: Node, optional: Node): Hole {
    return { name: name.sourceString, type: type.sourceString, optional: optional.numChildren > 0 };
  }
  // A library of the macros a text defines, read and checked at its first use: what reads no use carries no macro.
  static library(text: string, file: string): MercyMacros { return new MercyMacros(text, file); }
  readonly key: string;
  private read?: Map<string, Definition>;
  private readonly expanded = new Map<string, Fields>();
  private constructor(private readonly text: string, private readonly file: string) {
    this.key = `macros ${TextHash.of(text)}`;
  }
  // Every macro the text defines, checked (see definitions).
  names(): string[] { return [...this.definitions().keys()]; }
  expand(use: MacroUse): MacroExpansion {
    const macro = this.definitions().get(use.macro);
    if (!macro) { throw new Error(`Use of ${use.macro}: no macro ${use.macro} (${this.file} defines ${this.names().join(', ')})`); }
    const bindings = MercyMacros.bind(macro, use);
    const key = `${use.macro}\u0000${use.id}\u0000${JSON.stringify(bindings)}`;
    let fields = this.expanded.get(key);
    if (!fields) {
      fields = this.fields(macro, MercyMacros.fill(macro, use.id, bindings), `Use of ${use.macro}`);
      this.expanded.set(key, fields);
    }
    return { fields: structuredClone(fields), definition: { file: this.file, line: macro.line },
      bindings: Object.fromEntries(Object.entries(bindings).map(([k, a]) => [k, a.text])),
      named: Object.keys(bindings).filter(k => !['string', 'integer', 'Predicate']
        .includes(macro.holes.find(h => h.name === k)!.type)) };
  }
  private definitions(): Map<string, Definition> {
    if (this.read) { return this.read; }
    const { grammar, semantics } = MercyMacros.mercy, match = grammar.match(this.text, 'MacroText');
    if (match.failed()) { throw new Error(`${this.file}: ${match.message ?? 'not Mercy macros'}`); }
    const read = new Map<string, Definition>();
    for (const d of (semantics(match) as unknown as { value(): Definition[] }).value()) {
      if (read.has(d.name)) { throw new Error(`${this.file}:${d.line}: macro ${d.name} is defined twice`); }
      this.check(d); read.set(d.name, d);
    }
    return this.read = read;
  }
  // A macro's holes named once each, every bracketed part naming an optional one, and its body read by World filled
  // with a value of each hole's type, its optional parts written and not.
  private check(d: Definition): void {
    const at = `${this.file}:${d.line}: macro ${d.name}`;
    if (new Set(d.holes.map(h => h.name)).size !== d.holes.length) { throw new Error(`${at} names a hole twice`); }
    for (const part of MercyMacros.parts(d.body).filter(p => p.optional)) {
      if (!d.holes.some(h => h.optional && MercyMacros.names(part.text).includes(h.name))) {
        throw new Error(`${at}: [${part.text}] names no optional hole`);
      }
    }
    for (const given of [true, false]) {
      const sample = Object.fromEntries(d.holes.filter(h => given || !h.optional)
        .map(h => [h.name, MercyMacros.sample(h.type)]));
      this.fields(d, MercyMacros.fill(d, 'macro_use', sample), at);
    }
  }
  private static sample(type: string): MacroArgument {
    return type === 'string' ? { kind: 'words', text: '"…"' } : type === 'integer' ? { kind: 'value', text: '1' }
      : type === 'Predicate' ? { kind: 'predicate', text: 'true' } : { kind: 'value', text: 'macro_name' };
  }
  // Each argument given to its hole: by name where named, the rest in order to the holes not named; each of the
  // hole's type.
  private static bind(macro: Definition, use: MacroUse): Record<string, MacroArgument> {
    const at = `Use of ${macro.name}`, bound: Record<string, MacroArgument> = {};
    const named = new Set(use.args.flatMap(a => a.name ? [a.name] : []));
    const open = macro.holes.filter(h => !named.has(h.name));
    let next = 0;
    for (const a of use.args) {
      const hole = a.name ? macro.holes.find(h => h.name === a.name) : open[next++];
      if (!hole) { throw new Error(a.name ? `${at}: no hole ${a.name}` : `${at}: more than its ${macro.holes.length} holes`); }
      if (hole.name in bound) { throw new Error(`${at}: ${hole.name} is given twice`); }
      if (!this.fits(hole.type, a)) { throw new Error(`${at}: ${hole.name} wants ${this.wanted(hole.type)}, not ${a.text}`); }
      bound[hole.name] = a;
    }
    const missing = macro.holes.filter(h => !h.optional && !(h.name in bound)).map(h => h.name);
    if (missing.length) { throw new Error(`${at}: ${missing.join(', ')} not given`); }
    return bound;
  }
  private static fits(type: string, a: MacroArgument): boolean {
    switch (type) {
      case 'string': return a.kind === 'words';
      case 'integer': return a.kind === 'value' && /^\d+$/.test(a.text);
      case 'Predicate': return a.kind === 'predicate';
      default: return a.kind === 'value' && /^[A-Za-z][\w-]*$/.test(a.text);
    }
  }
  private static wanted(type: string): string {
    return type === 'string' ? 'words' : type === 'integer' ? 'a figure' : type === 'Predicate' ? 'a condition'
      : `a name (${type})`;
  }
  // The body filled: its optional parts written where their holes are given, each hole's name its argument, `$` and
  // `$x` the use's id and names made from it; a string of the body's own is left as it is.
  private static fill(macro: Definition, id: string, bound: Record<string, MacroArgument>): string {
    return this.parts(macro.body).map(p => p.optional && !this.names(p.text).every(n => n in bound
      || !macro.holes.some(h => h.name === n)) ? '' : this.words(p.text, (word, made) => {
      if (made !== undefined) { return made ? `${id}_${made}` : id; }
      const a = bound[word];
      return !a ? word : a.kind === 'predicate' ? `(${a.text})` : a.text;
    })).join('');
  }
  // The body cut at its brackets (outside strings): what is always written, and what is written only if given.
  private static parts(body: string): { text: string; optional: boolean }[] {
    const out: { text: string; optional: boolean }[] = [];
    let i = 0, from = 0, optional = false;
    for (; i < body.length; i++) {
      if (body[i] === '"') { i = this.closing(body, i); continue; }
      if (body[i] === '[' || body[i] === ']') {
        out.push({ text: body.slice(from, i), optional }); optional = body[i] === '['; from = i + 1;
      }
    }
    out.push({ text: body.slice(from), optional });
    return out;
  }
  private static closing(text: string, i: number): number {
    for (i++; i < text.length && text[i] !== '"'; i++) { if (text[i] === '\\') { i++; } }
    return i;
  }
  // The names a part of the body writes, outside its strings.
  private static names(text: string): string[] {
    const found: string[] = [];
    this.words(text, word => { found.push(word); return word; });
    return found;
  }
  // Each name outside a string (not a variable's, ?m) told to write: a hole's, or `$`/`$x` (made: '' or 'x').
  private static words(text: string, write: (word: string, made?: string) => string): string {
    let out = '';
    for (let i = 0; i < text.length;) {
      if (text[i] === '"') { const end = this.closing(text, i) + 1; out += text.slice(i, end); i = end; continue; }
      const m = /^\$([A-Za-z][\w]*)?|^\?[A-Za-z][\w-]*|^[A-Za-z][\w-]*/.exec(text.slice(i, i + 200));
      if (!m) { out += text[i]; i++; continue; }
      const t = m[0];
      out += t.startsWith('$') ? write(t, m[1] ?? '') : t.startsWith('?') ? t : write(t);
      i += t.length;
    }
    return out;
  }
  // What World reads the filled body as: its declarations' fields, said where the macro is wrong if it does not read.
  private fields(macro: Definition, filled: string, at: string): Fields {
    const text = `Module macro_${macro.name} "a use of ${macro.name}" {\n${filled}\n}`;
    const match = ModuleParser.grammar.match(text);
    if (match.failed()) {
      throw new Error(`${at}: its expansion is not World Kyr (macro ${macro.name}, ${this.file}:${macro.line}): ${Grammars.why(text)}`);
    }
    return (ModuleParser.semantics(match) as unknown as { parts(): Parts }).parts().fields
      .map(({ field, value }) => ({ field, value }));
  }
}
