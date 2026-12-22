import { MercyPhrases, type PhraseMatch } from './mercy-phrases';
import { SceneNames } from './scene-names';
import type { SceneAct, Seam } from './scene-types';
import { SceneHeads } from './scene-heads';
import { SceneValues } from './scene-values';
import { StatementsInPlace } from './statements-in-place';
import type { Change } from './module';

// A scene's acts (the interstitials an author writes in parentheses), each lowered by the first Mercy phrase whose
// reading it is and whose holes its words fill (SceneNames: a person by the cast, a place by the sets), or written as
// World's own statement where the author wrote Kyr in place (`(Assert fateTold(ysmay).)`). An empty `()` is refused,
// with the vocabulary; one no phrase reads is a seam that fails the module (never told as flavour).
export interface SceneWhere { file: string; names: SceneNames; phrases: MercyPhrases; seams: Seam[];
  declared: Map<string, string>; who: string; here?: string; page: string;
  // Whom the page is with: in view from its first line (SceneVoice).
  with?: string;
  // Whose own part it is (a PERSON's sections): who speaks there, where a name could be another's.
  own?: string }
// changes: the statements as the parser's own changes (OR-8392: a phrase's, MercyPhrases.changes; a glossary
// phrase made so), where every one of them is one; none where any is Kyr the author wrote in place.
// partAt: the line of the act that gave the first part, where a page that has no line for one says so (OR-8402).
export interface Lowered { statements: string[]; parts: string[]; needs: string[]; kyr: number; changes?: Change[];
  partAt?: number }
const raw = /^(Assert|Retract|Set|Increase|Decrease|Give|Spend|Restore|Slay|Bring|If|Resolve|Time)\b/;
export class SceneActs {
  static lower(acts: readonly SceneAct[], at: SceneWhere, told: string): Lowered {
    const out: Lowered = { statements: [], parts: [], needs: [], kyr: 0 };
    let changes: Change[] | undefined = [];
    for (const act of acts) {
      if (!act.text.trim()) {
        throw new Error(`${at.file}:${act.line}: an empty () is no act. Name one: ${at.phrases.vocabulary().join(' ')}`
          + ', or World Kyr in place: (Assert …)');
      }
      // A phrase of the script's glossary said as an act makes it so (SceneGlossary.makes): `(the pit is lit)`.
      const made = SceneHeads.glossary?.makes(act.text, at.who);
      if (made) {
        out.statements.push(...made);
        const facts = made.map(m => SceneValues.fact(m));
        changes = changes && facts.every(Boolean) ? [...changes, ...facts as Change[]] : undefined;
        continue;
      }
      if (SceneHeads.glossary && raw.test(act.text)) {
        throw new Error(`${at.file}:${act.line}: (${act.text}): an act on a page is said in words (a phrase of the `
          + 'glossary, or of data/rules/scene.mercy), never as Kyr');
      }
      if (raw.test(act.text)) {
        const s = act.text.trim().endsWith('.') || act.text.trim().endsWith('}') ? act.text.trim() : `${act.text.trim()}.`;
        (/^(Resolve|Time)\b/.test(s) ? out.parts : out.statements).push(s);
        if (/^(Resolve|Time)\b/.test(s)) { out.partAt ??= act.line; }
        out.kyr++;
        // The author's words read where they stand, as the statement grammar reads them (OR-8397): its changes, none
        // of them where it is a part (Resolve, Time: its line's own field, OR-8399), or not where the grammar refuses
        // them as one statement.
        const own = /^(Resolve|Time)\b/.test(s) ? [] : StatementsInPlace.read(act.text.trim());
        changes = changes && own ? [...changes, ...own] : undefined;
        continue;
      }
      const filled = this.phrase(act, at, told);
      if (!filled) {
        at.seams.push({ file: at.file, line: act.line, kind: 'interstitial', text: `(${act.text})`, error: true,
          wants: 'a phrase that reads it (data/rules/scene.mercy), or Kyr in place' });
        continue;
      }
      out.statements.push(...filled.filled.statements); out.parts.push(...filled.filled.parts);
      if (filled.filled.parts.length) { out.partAt ??= act.line; }
      if (filled.filled.needs) { out.needs.push(filled.filled.needs); }
      const own = filled.filled.statements.length ? MercyPhrases.changes(filled.phrase, filled.values) : [];
      changes = changes && own ? [...changes, ...own] : undefined;
    }
    return changes ? { ...out, changes } : out;
  }
  // A condition as an author says it ([if you know …], [unless the wall is built]): the first phrase of no act, only
  // a need, whose reading the words are and whose holes they fill; undefined where none reads it.
  static condition(text: string, at: SceneWhere): string | undefined {
    for (const m of at.phrases.matches(text)) {
      if (m.phrase.body.trim() || !m.phrase.needs) { continue; }
      const values = this.values(m, at, '');
      if (values) { return MercyPhrases.fill(m.phrase, values).needs; }
    }
    return undefined;
  }
  // The first phrase whose reading the words are and whose holes they fill.
  private static phrase(act: SceneAct, at: SceneWhere, told: string) {
    for (const m of at.phrases.matches(act.text)) {
      if (!m.phrase.body.trim()) { continue; }
      const values = this.values(m, at, told);
      if (values) { return { filled: MercyPhrases.fill(m.phrase, values), phrase: m.phrase, values }; }
    }
    return undefined;
  }
  private static values(m: PhraseMatch, at: SceneWhere, told: string): Record<string, string> | undefined {
    const values: Record<string, string> = {};
    for (const hole of m.phrase.holes) {
      const value = hole.name === 'who' ? at.who : hole.name === 'here' ? at.here
        : this.value(hole.type, m.words[hole.name], { at, told });
      if (value === undefined) { return undefined; }
      values[hole.name] = value;
    }
    return values;
  }
  private static value(type: string, words: string | undefined, by: { at: SceneWhere; told: string }):
    string | undefined {
    const { at, told } = by;
    const one = words !== undefined && /^[A-Za-z]\w*$/.test(words.trim()) ? words.trim() : undefined;
    switch (type) {
      case 'person': case 'group': return words === undefined ? undefined : at.names.person(words);
      case 'place': return words === undefined ? undefined : at.names.place(words);
      case 'belief': return words === undefined ? undefined : at.names.belief(words);
      case 'thing': return words === undefined ? undefined : at.names.thing(words) ?? one;
      case 'integer': return words === undefined ? undefined : /^\d+$/.test(words) ? words : this.count(words);
      case 'string': return words === undefined ? undefined : JSON.stringify(words);
      case 'dc': return one && (one.startsWith('dc_') ? one : `dc_${one.toLowerCase()}`);
      case 'thread': return words === undefined ? undefined : this.thread(words, at);
      case 'clue': return this.clue(at, told);
      default: return one;
    }
  }
  // A count said in words, to twenty (`Garrick owes you twelve coin`).
  static readonly numbers = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  private static count(words: string): string | undefined {
    const n = this.numbers.indexOf(words.trim().toLowerCase());
    return n < 0 ? undefined : String(n);
  }
  // A thread named in brackets: a fact of the module's own, declared once.
  private static thread(words: string, at: SceneWhere): string {
    const id = SceneNames.ident(words);
    if (!at.declared.has(id)) { at.declared.set(id, `Entity ${id}: fact ${JSON.stringify(words.trim())}.`); }
    return id;
  }
  // A clue of the page: what was told where it was found, a fact of its own.
  private static clue(at: SceneWhere, told: string): string {
    let n = 1;
    while (at.declared.has(`${at.page}_clue${n === 1 ? '' : n}`)) { n++; }
    const id = `${at.page}_clue${n === 1 ? '' : n}`;
    at.declared.set(id, `Discovery ${id} ${JSON.stringify(told.trim() || 'A clue.')}.`);
    return id;
  }
}
