import * as ohm from 'ohm-js';
import mercy from './Mercy.recipe.json';
import { Grammars } from './grammars';
import { ModuleParser } from './module-parser';
import { StatementParser } from './statement-parser';
import { TextHash } from './text-hash';
import type { Change } from './module';

// Mercy's phrases (OR-5630; doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28)): the scene
// script's acts. A phrase is a macro
// of statements called by the words an author writes in parentheses (`(+5 gold)`, `(Sonya liked that)`): each of its
// readings is a pattern whose `{hole}`s are its holes, and its body World's statements, filled as a macro's is (a
// hole's name replaced by what fills it, outside strings) and read by World. `needs` is what the act it is written in
// requires. Holes the author never writes are given by where the act stands: `who` (the actor of an act, the company
// in an event) and `here` (where it is done). Checked where it is defined: each body, filled with a value of each
// hole's type, must read as World's act, or the library says so at the phrase's line.
//   Phrase gold(who: group, n: integer) reads "+{n} gold" { Increase quantity(who, gold) by n. }
type Node = ohm.Node;
export interface PhraseHole { name: string; type: string }
// shaped: its statements as changes, its holes marked (see changes), read once, the first time it is used.
export interface Phrase { name: string; holes: PhraseHole[]; readings: string[]; needs?: string; body: string;
  line: number; shaped?: Change[] }
// A phrase matched: the words that filled each hole it reads, as the author wrote them.
export interface PhraseMatch { phrase: Phrase; words: Record<string, string> }
// A phrase filled: its statements, the parts it gives its act (Resolve, Time), and what the act needs.
export interface PhraseFilled { statements: string[]; parts: string[]; needs?: string }
export class MercyPhrases {
  // The holes given by where the act stands, never read from the author's words.
  static readonly given = ['who', 'here'];
  private static made?: { grammar: ohm.Grammar; semantics: ohm.Semantics };
  private static get mercy() {
    if (this.made) { return this.made; }
    const grammar = (ohm as unknown as { makeRecipe(recipe: unknown): ohm.Grammar }).makeRecipe(mercy);
    const semantics = grammar.createSemantics().addOperation<unknown>('value', {
      PhraseText: MercyPhrases.all, PhraseDefinition: MercyPhrases.definition });
    return this.made = { grammar, semantics };
  }
  private static all(this: void, d: Node): unknown[] {
    return d.children.map(c => (c as Node & { value(): unknown }).value());
  }
  private static definition(this: void, word: Node, name: Node, holes: Node, rest: Node): Phrase {
    const [readings, needs, body] = rest.children as [Node, Node, Node];
    return { name: name.sourceString, line: word.source.getLineAndColumn().lineNum,
      holes: holes.children[1]!.asIteration().children.map(h => ({ name: h.children[0]!.sourceString,
        type: h.children[2]!.sourceString })),
      readings: readings.children[1]!.asIteration().children.map(r => JSON.parse(r.sourceString) as string),
      needs: needs.numChildren ? needs.children[0]!.children[1]!.sourceString : undefined,
      body: body.sourceString.slice(1, -1).trim() };
  }
  static library(text: string, file: string): MercyPhrases { return new MercyPhrases(text, file); }
  private read?: Phrase[];
  private constructor(private readonly text: string, private readonly file: string) {}
  // What its phrases are, by their words' hash: what a lowering read through them is kept by (KeptLowerings).
  get key(): string { return this.hashed ??= TextHash.of(this.text); }
  private hashed?: string;
  phrases(): Phrase[] {
    if (this.read) { return this.read; }
    const { grammar, semantics } = MercyPhrases.mercy, match = grammar.match(this.text, 'PhraseText');
    if (match.failed()) { throw new Error(`${this.file}: ${match.message ?? 'not Mercy phrases'}`); }
    const read = (semantics(match) as unknown as { value(): Phrase[] }).value();
    for (const p of read) { this.check(p); }
    return this.read = read;
  }
  // Every reading, as an author writes it: the act vocabulary.
  vocabulary(): string[] { return this.phrases().flatMap(p => p.readings.map(r => `(${r})`)); }
  // Every phrase whose reading the words are, in the order the library defines them (the first that its words fill
  // is the one used: SceneActs).
  matches(words: string): PhraseMatch[] {
    const said = words.trim().replace(/\.$/, '').replace(/\s+/g, ' '), found: PhraseMatch[] = [];
    for (const phrase of this.phrases()) {
      for (const reading of phrase.readings) {
        const holes: string[] = [];
        const pattern = reading.split(/(\{\w+\})/).map(part => {
          const hole = /^\{(\w+)\}$/.exec(part)?.[1];
          if (!hole) { return part.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'); }
          holes.push(hole);
          // A count in figures, or in one word (`twelve`: SceneActs reads it).
          return phrase.holes.find(h => h.name === hole)?.type === 'integer' ? '(\\d+|[a-z]+)' : '(.+?)';
        }).join('');
        const m = new RegExp(`^${pattern}$`, 'i').exec(said);
        if (m) { found.push({ phrase, words: Object.fromEntries(holes.map((h, i) => [h, m[i + 1]!])) }); }
      }
    }
    return found;
  }
  // The phrase filled: each hole's name, outside strings, replaced by its value (a name, a figure, a string).
  static fill(phrase: Phrase, values: Record<string, string>): PhraseFilled {
    const filled = MercyPhrases.substitute(phrase.body, values);
    const sentences = MercyPhrases.sentences(filled);
    return { statements: sentences.filter(s => !MercyPhrases.part(s)), parts: sentences.filter(MercyPhrases.part),
      needs: phrase.needs && MercyPhrases.substitute(phrase.needs, values) };
  }
  private static part(this: void, s: string): boolean { return /^(Resolve|Time|Cost|Interrupted)\b/.test(s); }
  // A phrase's statements as the parser's own changes, filled (OR-8392): its body read once, each hole marked by a
  // value of its own (a name, a figure, a string: its mark), and each mark then replaced by what fills it. So an act
  // read by a phrase is handed to the compiler as values, with no Kyr written between them; the phrase's words are
  // the only Kyr read, as an author's are (data/rules/scene.mercy). Undefined where a hole's value is no name, figure
  // or string (what the mark could not stand for), which is then written as before.
  static changes(phrase: Phrase, values: Record<string, string>): Change[] | undefined {
    const shaped = phrase.shaped ??= this.shape(phrase);
    const by = new Map<string | number, unknown>();
    for (const [i, h] of phrase.holes.entries()) {
      const v = values[h.name];
      if (v === undefined) { return undefined; }
      if (h.type === 'integer') {
        if (!/^\d+$/.test(v)) { return undefined; }
        by.set(MercyPhrases.figure(i), Number(v));
      }
      else if (/^"/.test(v)) { by.set(MercyPhrases.word(i), JSON.parse(v) as string); }
      // A name, or what the act's own condition finds (`?here`, where a scene is with somebody: ActFinds).
      else if (/^\??[A-Za-z_]\w*$/.test(v)) { by.set(MercyPhrases.name(i), v); }
      else { return undefined; }
    }
    return MercyPhrases.filled(shaped, by) as Change[];
  }
  private static name(i: number): string { return `hzq${i}`; }
  private static word(i: number): string { return `szq${i}`; }
  private static figure(i: number): number { return 900001 + i; }
  private static shape(phrase: Phrase): Change[] {
    const marks = Object.fromEntries(phrase.holes.map((h, i) => [h.name, h.type === 'integer'
      ? String(MercyPhrases.figure(i)) : h.type === 'string' ? `"${MercyPhrases.word(i)}"` : MercyPhrases.name(i)]));
    return ModuleParser.parse(MercyPhrases.used(phrase, MercyPhrases.fill(phrase, marks))).actions[0]!.success;
  }
  // Each mark replaced by its value: a name or a word where it is a string, a figure where it is a number.
  private static filled(x: unknown, by: ReadonlyMap<string | number, unknown>): unknown {
    if (typeof x === 'string') { return by.has(x) ? by.get(x) : x; }
    const given = MercyPhrases.handedOver(x, by);
    if (given) { return given; }
    if (Array.isArray(x)) { return x.map(y => MercyPhrases.filled(y, by)); }
    if (x && typeof x === 'object') {
      const o = x as Record<string, unknown>;
      if (o.kind === 'number' && typeof o.value === 'number' && by.has(o.value)) {
        return { ...o, value: by.get(o.value) };
      }
      return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, MercyPhrases.filled(v, by)]));
    }
    return x;
  }
  // A Give whose thing or count is a hole, made again from what fills them: what a Give makes depends on both (one
  // thing handed, several counted, gold or rations so much more), and its marks had stood for neither (OR-8406: a
  // talk's `(give the kit)` had counted one kit in gifts where its Kyr hands it).
  private static handedOver(x: unknown, by: ReadonlyMap<string | number, unknown>): Change | undefined {
    const c = x as { call?: { name?: string; args?: string[] }; value?: { value?: unknown } };
    if (!c || typeof c !== 'object' || !c.call || !['handed', 'gifts'].includes(c.call.name ?? '')) { return undefined; }
    const [item, group] = c.call.args ?? [];
    const count = c.call.name === 'gifts' ? c.value?.value : 1;
    if (typeof item !== 'string' || typeof group !== 'string' || typeof count !== 'number') { return undefined; }
    if (!by.has(item) && !by.has(count)) { return undefined; }
    const n = by.has(count) ? by.get(count) : count, thing = by.has(item) ? by.get(item) : item;
    if (typeof n !== 'number' || typeof thing !== 'string') { return undefined; }
    return StatementParser.given(n, thing, by.has(group) ? by.get(group) as string : group) as Change;
  }
  private check(p: Phrase): void {
    const at = `${this.file}:${p.line}: phrase ${p.name}`;
    for (const r of p.readings) {
      for (const hole of r.match(/\{(\w+)\}/g) ?? []) {
        if (!p.holes.some(h => `{${h.name}}` === hole)) { throw new Error(`${at} reads ${hole}, not one of its holes`); }
      }
    }
    const sample = Object.fromEntries(p.holes.map(h => [h.name, h.type === 'integer' ? '1'
      : h.type === 'string' ? '"…"' : 'phrase_name']));
    const text = MercyPhrases.used(p, MercyPhrases.fill(p, sample));
    if (ModuleParser.grammar.match(text).failed()) {
      throw new Error(`${at}: its body is not World's act: ${Grammars.why(text)}`);
    }
  }
  // A phrase's use, filled, as the one act of a module of its own: its body read as World reads an act (the phrase's
  // words are the library author's), to check it and to shape its changes.
  private static used(p: Phrase, filled: PhraseFilled): string {
    const { statements, parts, needs } = filled;
    return `Module phrase_${p.name} "a use of ${p.name}" {\n  Action phrase_act "an act" {\n`
      + `${needs ? `    Requires ${needs}.\n` : ''}${parts.map(s => `    ${s}\n`).join('')}`
      + `    On success { ${statements.join(' ')} }\n  }\n}`;
  }
  // Each name outside a string that is a hole's, replaced.
  private static substitute(text: string, values: Record<string, string>): string {
    let out = '';
    for (let i = 0; i < text.length;) {
      if (text[i] === '"') { const end = this.closing(text, i) + 1; out += text.slice(i, end); i = end; continue; }
      const m = /^\?[A-Za-z][\w]*|^[A-Za-z][\w]*/.exec(text.slice(i, i + 200));
      if (!m) { out += text[i]; i++; continue; }
      out += m[0] in values ? values[m[0]] : m[0];
      i += m[0].length;
    }
    return out;
  }
  // A body cut into its sentences: each ends at a full stop outside strings, parentheses and braces.
  private static sentences(text: string): string[] {
    const out: string[] = [];
    let depth = 0, from = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i]!;
      if (c === '"') { i = this.closing(text, i); continue; }
      if (c === '(' || c === '{') { depth++; } else if (c === ')' || c === '}') { depth--; }
      const stop = c === '.' && depth === 0 && !/\d/.test(text[i + 1] ?? '');
      if (stop || (c === '}' && depth === 0)) { out.push(text.slice(from, i + 1).trim()); from = i + 1; }
    }
    return out.filter(Boolean);
  }
  private static closing(text: string, i: number): number {
    for (i++; i < text.length && text[i] !== '"'; i++) { if (text[i] === '\\') { i++; } }
    return i;
  }
}
