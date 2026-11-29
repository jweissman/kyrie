import { Sentences } from '../presentation/sentences';
import { SourceLiterals, type LiteralForm, type SourceLiteral } from './source-literals';

// Where a line's words were written (Studio, OR-3820): the literal a sentence of it is, or is a sentence of, with what
// its holes were filled with; or none, where no file the index was given holds it. found: the line's sentences, each
// with its source where it has one. whole: the line is the literal entire.
export interface SourceSentence {
  text: string; source?: SourceLiteral; holes?: Record<string, string>; also?: number;
  // A sentence no literal holds whole, composed by a writer of words an author wrote (To the customs-house): those.
  parts?: { text: string; source: SourceLiteral }[];
}
export interface SourceFound { text: string; sentences: SourceSentence[]; whole: boolean }
interface Keyed { literal: number; sentence: number; pattern?: RegExp; holes?: string[] }

// The words of a set of source files, indexed by sentence, so that any sentence the engine tells can be traced to the
// literal it came of (SourceLiterals): a sentence written whole by its words, and one with holes by its longest run of
// words written out, then checked against the literal's pattern (its holes any words). Lines are compared as the page
// sets them and as their authors wrote them alike: quotes curled or straight, space run together, any case. An
// authorable literal (Kyr, a template, a table) is preferred to a TypeScript writer's where both hold the words.
// Built from the texts given (a client's files, a spec's fragment), it reads nothing itself.
export class SourceIndex {
  private readonly literals: SourceLiteral[] = [];
  private readonly exact = new Map<string, Keyed[]>();
  private readonly patterned = new Map<string, Keyed[]>();
  private readonly byFile = new Map<string, SourceLiteral[]>();
  static readonly hole = /\{[A-Za-z_]?[\w.]*\}/g;
  private static readonly holed = /\{[A-Za-z_]?[\w.]*\}/;
  private constructor() {}
  static of(files: Record<string, string>): SourceIndex {
    const index = new SourceIndex();
    for (const [file, text] of Object.entries(files)) { index.add(file, text); }
    return index;
  }
  get size(): number { return this.literals.length; }
  // A file's words, in the order written (Studio's own lookups, a draft's literal by where it begins).
  of(file: string): readonly SourceLiteral[] { return this.byFile.get(file) ?? []; }
  literal(file: string, at: number): SourceLiteral | undefined { return this.of(file).find(l => l.at === at); }
  private add(file: string, text: string): void {
    const found = SourceLiterals.of(file, text);
    this.byFile.set(file, found);
    for (const literal of found) {
      const n = this.literals.push(literal) - 1;
      Sentences.split(literal.text).forEach((s, i) => this.key(n, i, s));
    }
  }
  private key(literal: number, sentence: number, words: string): void {
    const plain = SourceIndex.plain(words);
    if (!plain) { return; }
    if (!SourceIndex.holed.test(plain)) { this.put(this.exact, plain, { literal, sentence }); return; }
    const anchor = SourceIndex.anchor(plain);
    if (!anchor) { return; }
    this.put(this.patterned, anchor, { literal, sentence, pattern: SourceIndex.pattern(plain),
      holes: SourceIndex.named(plain) });
  }
  private put(map: Map<string, Keyed[]>, key: string, keyed: Keyed): void {
    const at = map.get(key);
    if (at) { at.push(keyed); } else { map.set(key, [keyed]); }
  }
  // Where a line told came from, sentence by sentence.
  find(text: string): SourceFound {
    const sentences = Sentences.split(text).map(s => this.sentence(s));
    const first = sentences[0]?.source;
    const whole = !!first && sentences.length === Sentences.split(first.text).length
      && sentences.every(s => s.source === first);
    return { text, sentences, whole };
  }
  private sentence(text: string): SourceSentence {
    const straight = SourceIndex.straight(text), plain = straight.toLowerCase();
    const exact: { k: Keyed; holes?: Record<string, string> }[] = (this.exact.get(plain) ?? []).map(k => ({ k }));
    const patterned = exact.length ? [] : this.candidates(straight);
    const found: { k: Keyed; holes?: Record<string, string> }[] = [...exact, ...patterned]
      .sort((a, b) => this.rank(a.k) - this.rank(b.k));
    const best = found[0];
    if (!best) { return { text, ...this.parts(straight) }; }
    return { text, source: this.literals[best.k.literal]!, ...best.holes ? { holes: best.holes } : {},
      ...found.length > 1 ? { also: found.length - 1 } : {} };
  }
  private candidates(straight: string): { k: Keyed; holes: Record<string, string> }[] {
    const words = SourceIndex.words(straight.toLowerCase()), seen = new Set<Keyed>();
    const out: { k: Keyed; holes: Record<string, string> }[] = [];
    const windows = [3, 2].flatMap(n => words.slice(0, Math.max(0, words.length - n + 1))
      .map((_, i) => words.slice(i, i + n).join(' ')));
    for (const window of windows) {
      for (const k of this.patterned.get(window) ?? []) {
        if (seen.has(k)) { continue; }
        seen.add(k);
        const m = k.pattern!.exec(straight);
        if (m) { out.push({ k, holes: Object.fromEntries(k.holes!.map((h, j) => [h, m[j + 1] ?? ''])) }); }
      }
    }
    return out;
  }
  // The longest runs of two words or more of a short composed sentence that are a literal whole (an author's name of
  // a place in a writer's way to it), each once, longest first.
  private parts(straight: string): Pick<SourceSentence, 'parts'> {
    const words = straight.split(' ');
    if (words.length > 12) { return {}; }
    const parts: NonNullable<SourceSentence['parts']> = [], taken = new Set<number>();
    for (let n = words.length - 1; n >= 2; n--) {
      for (let i = 0; i + n <= words.length; i++) {
        if (words.slice(i, i + n).some((_, j) => taken.has(i + j))) { continue; }
        const text = words.slice(i, i + n).join(' '), k = this.exact.get(SourceIndex.plain(text))
          ?.find(e => this.literals[e.literal]!.form !== 'typescript');
        if (!k) { continue; }
        parts.push({ text, source: this.literals[k.literal]! });
        for (let j = i; j < i + n; j++) { taken.add(j); }
      }
    }
    return parts.length ? { parts } : {};
  }
  // Whether a sentence as told is a sentence as written, its holes any words.
  static matches(written: string, told: string): boolean {
    const plain = this.plain(written);
    return this.holed.test(plain) ? this.pattern(plain).test(this.straight(told)) : plain === this.plain(told);
  }
  private rank(k: Keyed): number { return SourceIndex.rank(this.literals[k.literal]!.form); }
  private static rank(form: LiteralForm): number { return form === 'typescript' ? 1 : 0; }
  // A line as it is compared: quotes straight, dashes and space as one, any case, no stop at its end.
  static plain(text: string): string { return this.straight(text).toLowerCase(); }
  static straight(text: string): string {
    return text.replace(/[‘’]/g, '\'').replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
  }
  // A sentence's words as it is looked up by: each word of it, its marks taken off.
  private static words(plain: string): string[] {
    return plain.split(' ').map(w => w.replace(/^[^\p{L}\p{N}{]+|[^\p{L}\p{N}}]+$/gu, '')).filter(Boolean);
  }
  // A sentence with holes is looked up by the first two or three whole words of its longest run of words written out
  // (a word against a hole is only part of one, and is left out of it).
  private static anchor(plain: string): string | undefined {
    const runs = plain.split(this.hole).map((run, i, all) => {
      const words = run.split(' ');
      const whole = words.slice(i > 0 ? 1 : 0, i < all.length - 1 ? -1 : undefined).join(' ');
      return this.words(whole);
    }).sort((a, b) => b.length - a.length);
    const run = runs[0] ?? [];
    return run.length >= 2 ? run.slice(0, 3).join(' ') : undefined;
  }
  private static named(plain: string): string[] {
    return [...plain.matchAll(this.hole)].map(m => m[0].slice(1, -1));
  }
  private static pattern(plain: string): RegExp {
    const parts = plain.split(this.hole).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`^${parts.join('(.+?)')}$`, 'i');
  }
}
