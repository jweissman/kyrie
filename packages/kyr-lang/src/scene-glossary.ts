import { Grammars } from './grammars';
import { ModuleWriter } from './module-writer';
import { SceneValues } from './scene-values';
import type { SceneFile } from './scene-types';

// A script's own words for its conditions (OR-8097;
// doc/design/proposal-2026-12-09-script-dialect.md (archived: docs-prune-2026-12-28), slice 3): its
// glossary, a line each, `<words>: <condition>`, `you` in it the company (or whoever acts, in a choice). Each phrase
// lowers to its condition, written in place; a page says its conditions in these words, joined by `and`, `or` and
// `not`. There a phrase is a name and no more: a condition used once may be said straight in Kyr where it stands
// (`[when unlit(pit) and you have a match left]`), and to name it, or to take its name away, leaves the module as it
// was (OR-11258). A phrase whose condition is facts alone (`the pit is lit: not unlit(pit)`) is also an act: said in
// parentheses, it makes them so (`(the pit is lit)` retracts unlit(pit)). No phrase is said twice, whatever its
// capitals and spaces: a second meaning had taken the first one's place, and changed what an act far from it does, with
// nothing said (OR-11257).
interface Phrase { words: string; condition: string; line: number }
export class SceneGlossary {
  // The marker a condition's company stands at until it is lowered for the company or for whoever acts.
  static readonly you = 'you';
  private readonly phrases = new Map<string, Phrase>();
  // The conditions it defines of whoever it asks of (OR-8434): `inMill(you): at(you, pit) or …`, each a query of one
  // argument, read by other lines of the glossary by its name (`you are out of the mill: not inMill(you)`).
  private readonly defined = new Map<string, Phrase>();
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
    const kyr = condition, named = /^([a-z]\w*)\((\w+)\)$/.exec(words);
    if (!SceneGlossary.reads(kyr)) {
      throw new Error(`${this.file}:${line}: ${words}: ${condition} is not a condition: ${Grammars.why(kyr, 'Predicate')}`);
    }
    if (named) {
      if (named[2] !== SceneGlossary.you || !/\byou\b/.test(kyr)) {
        throw new Error(`${this.file}:${line}: ${words}: a condition defined is of you (<name>(you): <condition of you>)`);
      }
      this.once(this.defined.get(named[1]!), words, line);
      this.defined.set(named[1]!, { words: named[1]!, condition: kyr, line });
      return;
    }
    if (/[()]/.test(words)) { throw new Error(`${this.file}:${line}: ${words}: a phrase is words, or <name>(you)`); }
    this.once(this.phrases.get(SceneGlossary.key(words)), words, line);
    this.phrases.set(SceneGlossary.key(words), { words, condition: kyr, line });
  }
  // Whether words are a condition of Kyr's. A slot the opening fills when it is written for a life (`{held_lying}`:
  // whether its gear lies in a heap) stands for one here, read as one when checked and filled before the module is
  // compiled (StockOpenings.write).
  private static reads(kyr: string): boolean {
    return Grammars.kyr.match(kyr.replace(/\{\w+\}/g, 'true'), 'Predicate').succeeded();
  }
  // Refuses words the glossary holds already, naming the line that says them first.
  private once(first: Phrase | undefined, words: string, line: number): void {
    if (!first) { return; }
    throw new Error(`${this.file}:${line}: ${words}: said already at ${this.file}:${first.line} (${first.words}: `
      + `${first.condition}): a phrase has one meaning`);
  }
  // The conditions it defines, each the parser's own query of one argument, you (OR-8434).
  queries(): string[] {
    return [...this.defined.values()].map(d => SceneValues.query(d.words, d.condition));
  }
  // The flags the script keeps (its front matter's `flags:`, OR-8097): each a relation of its own, declared here with
  // as many arguments as its glossary writes it with, and private (bookkeeping the script and its Kyr alone read: the
  // continuity census counts a change of it silent where no line of its telling witnesses it, OR-8131).
  declared(names: readonly string[]): string[] {
    return names.map(name => {
      const call = new RegExp(String.raw`\b${name}\(([^)]*)\)`);
      const use = [...this.phrases.values()].map(p => call.exec(p.condition)).find(Boolean);
      if (!use) { throw new Error(`${this.file}: flags: ${name}: no phrase of the glossary reads it`); }
      const n = use[1]!.split(',').filter(x => x.trim()).length;
      return SceneValues.relation(name, Array.from({ length: n }, () => 'group'), true);
    });
  }
  private static key(words: string): string { return words.trim().toLowerCase().replace(/\s+/g, ' '); }
  // A condition said in the glossary's words, as Kyr (the company at the marker): each term a phrase, or `not` one,
  // joined by `and` and `or`; or a term that is Kyr as it stands, `you` in it the company as in the glossary.
  condition(text: string, line: number): string {
    return SceneGlossary.terms(text).map((part, i) => i % 2 ? part : this.term(part, line)).join(' ');
  }
  // Its terms and the `and`s and `or`s between them, those outside every bracket.
  private static terms(text: string): string[] {
    const out = [''];
    let depth = 0;
    for (const part of text.split(/([()]|\s+(?:and|or)\s+)/)) {
      if (part === '(') { depth++; } else if (part === ')') { depth--; }
      if (!depth && /^\s+(and|or)\s+$/.test(part)) { out.push(part.trim(), ''); } else { out[out.length - 1] += part; }
    }
    return out;
  }
  // Whether the words are a phrase of it, whole.
  holds(words: string): boolean { return this.phrases.has(SceneGlossary.key(words)); }
  private term(text: string, line: number): string {
    const not = /^not\s+/.test(text), words = text.replace(/^not\s+/, '');
    const p = this.phrases.get(SceneGlossary.key(words));
    if (!p && !SceneGlossary.reads(words)) {
      throw new Error(/[()]/.test(words)
        ? `${this.file}:${line}: "${words}" is not a condition: ${Grammars.why(words, 'Predicate')}`
        : `${this.file}:${line}: "${words}" is no phrase of the glossary (${[...this.phrases.values()].map(x => x.words)
          .join('; ')})`);
    }
    // Written in place, as its definition (the engine's reckonings read a condition's facts, never through a query:
    // the gold's ease of a check had gone blind behind one).
    return `${not ? 'not ' : ''}(${p?.condition ?? words})`;
  }
  // The phrase that says the opposite of one (`Aled is still bound: not freed(you)` of `Aled is free: freed(you)`),
  // where the glossary holds one: what a page says in place of `not <phrase>`, so that it reads as English.
  opposite(words: string): string | undefined {
    const p = this.phrases.get(SceneGlossary.key(words));
    if (!p) { return undefined; }
    return [...this.phrases.values()].find(q => q !== p
      && SceneGlossary.bare(q.condition) === SceneGlossary.negated(p.condition))?.words;
  }
  private static bare(c: string): string { return c.replace(/\s+/g, '').replace(/^\((.*)\)$/, '$1'); }
  private static negated(c: string): string {
    const b = this.bare(c);
    return /^not/.test(b) ? b.slice(3).replace(/^\((.*)\)$/, '$1') : `not${b}`;
  }
  // Each `not <phrase>` a page says where the glossary has the phrase's opposite: a warning at its line.
  awkward(file: SceneFile): { line: number; said: string; opposite: string }[] {
    const out: { line: number; said: string; opposite: string }[] = [];
    for (const page of file.pages.filter(p => p.kind !== 'GLOSSARY')) {
      const texts = [{ text: page.head, line: page.line }, ...page.beats.flatMap(b => [
        ...'guards' in b ? b.guards.map(g => ({ text: g, line: b.line })) : [],
        ...b.kind === 'option' ? [{ text: b.label, line: b.line }] : []])];
      for (const { text, line } of texts) {
        for (const m of text.matchAll(/\bnot\s+(.+?)(?=\s+(?:and|or)\s|[;:\]]|$)/g)) {
          const opposite = this.opposite(m[1]!.trim());
          if (opposite) { out.push({ line, said: `not ${m[1]!.trim()}`, opposite }); }
        }
      }
    }
    return out;
  }
  // What is so from the start, said in the glossary's phrases (front matter's `start:`, `,` apart): each made so before
  // the first page, as an act would make it (`start: the rope is strung across the steps, his men answer to him`).
  start(words: string): string[] {
    return words.split(',').map(w => w.trim()).filter(Boolean).flatMap(w => {
      const made = this.makes(w, 'party')?.map(s => SceneValues.fact(s));
      if (!made?.length || !made.every(c => c && c.kind !== 'retract')) {
        throw new Error(`${this.file}: start: ${w}: ${this.has(w) ? 'more than facts, which nothing can make so'
          : 'no phrase of the glossary'}`);
      }
      return made.map(c => SceneValues.initially(c!));
    });
  }
  has(words: string): boolean { return this.phrases.has(SceneGlossary.key(words.replace(/^not\s+/, ''))); }
  // What making a phrase so writes (its facts asserted, its `not` facts retracted, a measure it says is so much set to
  // it: `he comes down: at(captain, cellar) and arrivedAt(captain) == watch(clock)`), for whoever; undefined where its
  // condition is more (at least so many, either of two), which no act can make so.
  makes(words: string, who: string): string[] | undefined {
    const not = /^not\s+/.test(words.trim()), p = this.phrases.get(SceneGlossary.key(words.replace(/^not\s+/, '')));
    if (!p) { return undefined; }
    const literals = p.condition.split(/\s+and\s+/).map(l => l.trim());
    const out: string[] = [];
    for (const l of literals) {
      const so = /^\w+\([^()]*\)\s*==\s*(\d+|\w+\([^()]*\))$/.test(l);
      if (so && !not) { out.push(ModuleWriter.change(SceneValues.so(l.replace(/\byou\b/g, who)))); continue; }
      const m = /^(not\s+)?(\w+\([^()]*\))$/.exec(l);
      if (!m) { return undefined; }
      if (not && literals.length > 1) { return undefined; }
      const negated = !!m[1] !== not, fact = m[2]!.replace(/\byou\b/g, who);
      out.push(`${negated ? 'Retract' : 'Assert'} ${fact}.`);
    }
    return out;
  }
}
