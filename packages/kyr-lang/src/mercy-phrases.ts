import * as ohm from 'ohm-js';
import mercy from './Mercy.recipe.json';
import { Grammars } from './grammars';
import { ModuleParser } from './module-parser';

// Mercy's phrases (OR-5630; doc/design/direction-2026-12-01-authoring.md): the scene script's acts. A phrase is a macro
// of statements called by the words an author writes in parentheses (`(+5 gold)`, `(Sonya liked that)`): each of its
// readings is a pattern whose `{hole}`s are its holes, and its body World's statements, filled as a macro's is (a
// hole's name replaced by what fills it, outside strings) and read by World. `needs` is what the act it is written in
// requires. Holes the author never writes are given by where the act stands: `who` (the actor of an act, the company
// in an event) and `here` (where it is done). Checked where it is defined: each body, filled with a value of each
// hole's type, must read as World's act, or the library says so at the phrase's line.
//   Phrase gold(who: group, n: integer) reads "+{n} gold" { Increase quantity(who, gold) by n. }
type Node = ohm.Node;
export interface PhraseHole { name: string; type: string }
// A condition (OR-5980) has no body: what its readings mean is its predicate, `means`.
export interface Phrase { name: string; holes: PhraseHole[]; readings: string[]; needs?: string; body: string;
  line: number; means?: string }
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
      PhraseText: MercyPhrases.all, PhraseDefinition: MercyPhrases.definition,
      ConditionDefinition: MercyPhrases.condition });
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
  private static condition(this: void, word: Node, name: Node, holes: Node, rest: Node): Phrase {
    const [readings, , means] = rest.children as [Node, Node, Node];
    return { name: name.sourceString, line: word.source.getLineAndColumn().lineNum, body: '',
      holes: holes.children[1]!.asIteration().children.map(h => ({ name: h.children[0]!.sourceString,
        type: h.children[2]!.sourceString })),
      readings: readings.children[1]!.asIteration().children.map(r => JSON.parse(r.sourceString) as string),
      means: means.sourceString.trim() };
  }
  static library(text: string, file: string): MercyPhrases { return new MercyPhrases(text, file); }
  private read?: Phrase[];
  private constructor(private readonly text: string, private readonly file: string) {}
  phrases(): Phrase[] {
    if (this.read) { return this.read; }
    const { grammar, semantics } = MercyPhrases.mercy, match = grammar.match(this.text, 'PhraseText');
    if (match.failed()) { throw new Error(`${this.file}: ${match.message ?? 'not Mercy phrases'}`); }
    const read = (semantics(match) as unknown as { value(): Phrase[] }).value();
    for (const p of read) { this.check(p); }
    return this.read = read;
  }
  // Every reading, as an author writes it: the act vocabulary (and a guard's, the conditions': `[when …]`).
  vocabulary(kind: 'act' | 'condition' = 'act'): string[] {
    return this.phrases().filter(p => (kind === 'condition') === (p.means !== undefined))
      .flatMap(p => p.readings.map(r => kind === 'act' ? `(${r})` : `[when ${r}]`));
  }
  // Every phrase of the kind whose reading the words are, in the order the library defines them (the first that its
  // words fill is the one used: SceneActs, SceneConditions).
  matches(words: string, kind: 'act' | 'condition' = 'act'): PhraseMatch[] {
    const said = words.trim().replace(/\.$/, '').replace(/\s+/g, ' '), found: PhraseMatch[] = [];
    for (const phrase of this.phrases().filter(p => (kind === 'condition') === (p.means !== undefined))) {
      for (const reading of phrase.readings) {
        const holes: string[] = [];
        const pattern = reading.split(/(\{\w+\})/).map(part => {
          const hole = /^\{(\w+)\}$/.exec(part)?.[1];
          if (!hole) { return part.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'); }
          holes.push(hole);
          return phrase.holes.find(h => h.name === hole)?.type === 'integer' ? '(\\d+)' : '(.+?)';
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
  private static part(this: void, s: string): boolean { return /^(Resolve|Time|Cost)\b/.test(s); }
  // A condition filled: its predicate, each hole's name replaced by its value.
  static meant(phrase: Phrase, values: Record<string, string>): string {
    return MercyPhrases.substitute(phrase.means ?? 'true', values);
  }
  private check(p: Phrase): void {
    const at = `${this.file}:${p.line}: ${p.means === undefined ? 'phrase' : 'condition'} ${p.name}`;
    for (const r of p.readings) {
      for (const hole of r.match(/\{(\w+)\}/g) ?? []) {
        if (!p.holes.some(h => `{${h.name}}` === hole)) { throw new Error(`${at} reads ${hole}, not one of its holes`); }
      }
    }
    const sample = Object.fromEntries(p.holes.map(h => [h.name, h.type === 'integer' ? '1'
      : h.type === 'string' ? '"…"' : 'phrase_name']));
    if (p.means !== undefined) {
      const predicate = MercyPhrases.meant(p, sample);
      if (Grammars.kyr.match(predicate, 'Predicate').failed()) {
        throw new Error(`${at}: what it means is not a Kyr condition: ${Grammars.why(predicate, 'Predicate')}`);
      }
      return;
    }
    const { statements, parts, needs } = MercyPhrases.fill(p, sample);
    const text = `Module phrase_${p.name} "a use of ${p.name}" {\n  Action phrase_act "an act" {\n`
      + `${needs ? `    Requires ${needs}.\n` : ''}${parts.map(s => `    ${s}\n`).join('')}`
      + `    On success { ${statements.join(' ')} }\n  }\n}`;
    if (ModuleParser.grammar.match(text).failed()) {
      throw new Error(`${at}: its body is not World's act: ${Grammars.why(text)}`);
    }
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
