import { Grammars } from './grammars';
import { SceneNames } from './scene-names';
import type { SceneFile } from './scene-types';

// A script's own words for its conditions (OR-8097; doc/design/proposal-2026-12-09-script-dialect.md, slice 3): its
// glossary, a line each, `<words>: <condition>`, the condition the one place a predicate is written, `you` in it the
// company (or whoever acts, in a choice). Each phrase lowers to its condition, written in place; a page says
// its conditions in these words, joined by `and`, `or` and `not`, and a predicate written on a page is an error at its
// line. A phrase whose condition is facts alone (`the pit is lit: not unlit(pit)`) is also an act: said in
// parentheses, it makes them so (`(the pit is lit)` retracts unlit(pit)), and a link to a page whose head is that
// phrase makes it true.
interface Phrase { words: string; ident: string; condition: string; you: boolean; line: number }
export class SceneGlossary {
  // The marker a condition's company stands at until it is lowered for the company or for whoever acts.
  static readonly you = 'you';
  private readonly phrases = new Map<string, Phrase>();
  constructor(readonly file: string) {}
  static of(file: SceneFile): SceneGlossary | undefined {
    const page = file.pages.find(p => p.kind === 'GLOSSARY');
    if (!page) { return undefined; }
    const g = new SceneGlossary(file.file);
    for (const b of page.beats) {
      if (b.kind === 'fence' || !('line' in b)) { continue; }
      const text = b.kind === 'plain' ? b.text : b.kind === 'speech' ? `${b.speaker}. ${b.words}` : '';
      const m = /^(.+?):\s+(.+)$/.exec(text);
      if (!m) { throw new Error(`${file.file}:${b.line}: a glossary line is <words>: <condition>`); }
      g.add(m[1]!.trim(), m[2]!.trim(), b.line);
    }
    return g;
  }
  private add(words: string, condition: string, line: number): void {
    const kyr = condition;
    if (Grammars.kyr.match(kyr, 'Predicate').failed()) {
      throw new Error(`${this.file}:${line}: ${words}: ${condition} is not a condition: ${Grammars.why(kyr, 'Predicate')}`);
    }
    const ident = `said_${SceneNames.ident(words)}`;
    this.phrases.set(SceneGlossary.key(words), { words, ident, condition: kyr, you: /\byou\b/.test(kyr), line });
  }
  private static key(words: string): string { return words.trim().toLowerCase().replace(/\s+/g, ' '); }
  // Each phrase as a Query of the module.
  queries(): string[] {
    return [...this.phrases.values()].map(p => `Query ${p.ident}(${p.you ? 'who: group' : ''}) means `
      + `${p.condition.replace(/\byou\b/g, 'who')}.`);
  }
  // A condition said in the glossary's words, as Kyr (the company at the marker): each term a phrase, or `not` one,
  // joined by `and` and `or`. A predicate written in place, or words the glossary does not hold, is said at its line.
  condition(text: string, line: number): string {
    if (/[()]/.test(text)) {
      throw new Error(`${this.file}:${line}: [${text}]: a condition on a page is said in the glossary's words, never `
        + 'as a predicate (## Glossary: <words>: <condition>)');
    }
    return text.split(/\s+(and|or)\s+/).map((part, i) => i % 2 ? part : this.term(part, line)).join(' ');
  }
  private term(text: string, line: number): string {
    const not = /^not\s+/.test(text), words = text.replace(/^not\s+/, '');
    const p = this.phrases.get(SceneGlossary.key(words));
    if (!p) {
      throw new Error(`${this.file}:${line}: "${words}" is no phrase of the glossary (${[...this.phrases.values()]
        .map(x => x.words).join('; ')})`);
    }
    // Written in place, as its definition (the engine's reckonings read a condition's facts, never through a query:
    // the gold's ease of a check had gone blind behind one).
    return `${not ? 'not ' : ''}(${p.condition})`;
  }
  has(words: string): boolean { return this.phrases.has(SceneGlossary.key(words.replace(/^not\s+/, ''))); }
  // What making a phrase so writes (its facts asserted, its `not` facts retracted), for whoever; undefined where its
  // condition is more than facts (a count, a query), which no act can make so.
  makes(words: string, who: string): string[] | undefined {
    const not = /^not\s+/.test(words.trim()), p = this.phrases.get(SceneGlossary.key(words.replace(/^not\s+/, '')));
    if (!p) { return undefined; }
    const literals = p.condition.split(/\s+and\s+/).map(l => l.trim());
    const out: string[] = [];
    for (const l of literals) {
      const m = /^(not\s+)?(\w+\([^()]*\))$/.exec(l);
      if (!m) { return undefined; }
      if (not && literals.length > 1) { return undefined; }
      const negated = !!m[1] !== not, fact = m[2]!.replace(/\byou\b/g, who);
      out.push(`${negated ? 'Retract' : 'Assert'} ${fact}.`);
    }
    return out;
  }
}
