import type * as ohm from 'ohm-js';

// Ohm's matching made to try less, each text matched exactly as it was, node for node, and refused in the same words
// (test/small/quick-match). A match being traced, or one gone over again for what it failed on, goes ohm's own way.
//
// The space before each part of a rule. In a rule with a capital ohm applies its `spaces` before every part it tries,
// a rule entered, noted and taken off again at each, and nearly every one finds a single space or none: a third of
// what reading a world's Kyr cost. Kyr's space is a character no higher than " " or a comment (KyrCore's
// `space += comment`), and is passed over here as the characters it is.
//
// The first word of each of a rule's alternatives (`Declaration = Observation | Initial | Passage | …`, some fifty):
// where every way an alternative may begin is a word written in the grammar, one whose words are not what stands next
// is not entered to find that out.
interface Stream { source: string; pos: number; examinedLength: number; nextCodePoint(): number }
interface Matching {
  grammar: ohm.Grammar; inputStream: Stream; trace?: unknown[]; recordedFailures?: object;
  rightmostFailurePosition: number;
  skipSpaces(): number; skipSpacesIfInSyntacticContext(): number; inSyntacticContext(): boolean;
  inLexifiedContext(): boolean; currentApplication(): { ruleName: string } | undefined; eval(e: Part): boolean;
}
// A part of a rule as ohm holds it: a word (obj), a rule applied, several in turn, or one of several.
interface Part { obj?: unknown; ruleName?: string; args?: unknown[]; factors?: Part[]; terms?: Part[];
  eval(state: Matching): boolean }
// One of several alternatives, with the words each may begin with (none where it may begin otherwise), in the grammar
// they were read in.
interface Chosen extends Part { terms: Part[]; words: (string[] | undefined)[]; among: ohm.Grammar }
interface Rules { rules: Record<string, { body: Part }>; _matchStateInitializer?: (state: Matching) => void }
export class QuickMatch {
  // The fewest alternatives worth choosing among by their words.
  private static readonly least = 4;
  static of(grammar: ohm.Grammar): ohm.Grammar {
    const g = grammar as unknown as Rules;
    // ohm's own hook, called as each match begins with what it matches in (its indentation-sensitive grammars').
    g._matchStateInitializer = QuickMatch.begin;
    for (const name in g.rules) {
      const { body } = g.rules[name]!, words = body.terms?.map(t => QuickMatch.words(g.rules, t, [])) ?? [];
      if (words.filter(w => w).length >= QuickMatch.least) {
        Object.assign(body, { words, among: grammar, eval: QuickMatch.choose });
      }
    }
    return grammar;
  }
  private static begin(this: void, state: Matching): void {
    state.skipSpaces = QuickMatch.skip; state.inSyntacticContext = QuickMatch.syntactic;
    state.inputStream.nextCodePoint = QuickMatch.point;
  }
  // What a match does as ohm has it, where it does not do it as here.
  private static own(state: Matching): Matching { return Object.getPrototypeOf(state) as Matching; }
  private static skip(this: Matching): number {
    if (this.trace) { return QuickMatch.own(this).skipSpaces.call(this); }
    const { source } = this.inputStream;
    let at = this.inputStream.pos;
    for (;;) {
      while (source.charCodeAt(at) <= 32) { at++; }
      if (source.charCodeAt(at) !== 47 || source.charCodeAt(at + 1) !== 47) { return this.inputStream.pos = at; }
      const end = source.indexOf('\n', at);
      at = end < 0 ? source.length : end;
    }
  }
  // Whether a rule's name begins with a capital, by its first letter's code: ohm had each name's letter made a capital
  // again and compared, at every part of every rule.
  private static syntactic(this: Matching): boolean {
    const code = this.currentApplication()?.ruleName.charCodeAt(0);
    return code === undefined || code > 122 ? QuickMatch.own(this).inSyntacticContext.call(this)
      : code < 97 && !this.inLexifiedContext();
  }
  // A character read where a rule names a range of them, from the text and not from a copy of all of it after it.
  private static point(this: Stream): number {
    const point = this.source.codePointAt(this.pos)!;
    this.pos += point > 0xffff ? 2 : 1;
    if (this.pos > this.examinedLength) { this.examinedLength = this.pos; }
    return point;
  }
  // Only those alternatives entered whose first word may be what stands next. The rest fail where they begin, as they
  // did.
  private static choose(this: Chosen, state: Matching): boolean {
    if (state.grammar !== this.among || state.trace || state.recordedFailures) {
      return (Object.getPrototypeOf(this) as Part).eval.call(this, state);
    }
    const stream = state.inputStream, { source, pos } = stream, at = state.skipSpacesIfInSyntacticContext();
    stream.pos = pos;
    for (let i = 0; i < this.terms.length; i++) {
      if (this.words[i]?.every(w => !source.startsWith(w, at))) {
        if (at > state.rightmostFailurePosition) { state.rightmostFailurePosition = at; }
      } else if (state.eval(this.terms[i]!)) { return true; }
    }
    return false;
  }
  // The words a part of a rule may begin with, where it can begin with nothing else.
  private static words(rules: Rules['rules'], e: Part, within: string[]): string[] | undefined {
    if (typeof e.obj === 'string') { return e.obj ? [e.obj] : undefined; }
    if (e.factors) { return e.factors[0] && QuickMatch.words(rules, e.factors[0], within); }
    if (e.terms) {
      const all = e.terms.map(t => QuickMatch.words(rules, t, within));
      return all.every(w => w) ? all.flatMap(w => w!) : undefined;
    }
    const rule = e.ruleName && !e.args?.length && !within.includes(e.ruleName) ? rules[e.ruleName] : undefined;
    return rule && QuickMatch.words(rules, rule.body, [...within, e.ruleName!]);
  }
}
