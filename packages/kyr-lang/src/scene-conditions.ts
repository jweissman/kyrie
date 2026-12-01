import { MercyPhrases, type PhraseMatch } from './mercy-phrases';
import type { SceneNames } from './scene-names';

// A guard's condition read (OR-5980; doc/design/direction-2026-12-01-authoring.md): `[when …]` and a page's `when`,
// cut at its top-level `and`s, each conjunct read by the first Mercy condition whose reading it is and whose holes its
// words fill (data/rules/scene.mercy: `[when the ear is known]` is knows(party, ear_known)), within its `or`s, `not`s
// and parentheses, which keep their shape. A part no condition reads stays Kyr, as written.
// Nothing is guessed: a name is the module's own (a flag, a query, a measure, a fact, a thing's state) or the cast's,
// and what reads is shown lowered by `bin/kyrie scene lower`.
export interface ConditionWhere { file: string; names: SceneNames; phrases: MercyPhrases; who: string; here?: string;
  // Whom the page is with: who "she" or "he" is in a condition.
  with?: string }
// The condition in Kyr, and how many of its conjuncts were phrases and how many written Kyr.
// written: each part kept as Kyr, as it was written.
export interface ConditionRead { kyr: string; phrased: number; written: number; parts: string[] }
export class SceneConditions {
  static read(text: string, at: ConditionWhere): ConditionRead {
    const read: ConditionRead = { kyr: '', phrased: 0, written: 0, parts: [] };
    read.kyr = this.either(text.trim(), at, read);
    return read;
  }
  // Its `or`s, then its `and`s, then each part: a `not`, a parenthesis read within, or a phrase or Kyr as written. Each
  // part is replaced by what it means, so the condition keeps the shape it was written in.
  private static either(text: string, at: ConditionWhere, read: ConditionRead): string {
    return this.split(text, 'or').map(d => this.split(d, 'and').map(c => this.part(c, at, read)).join(' and '))
      .join(' or ');
  }
  private static part(c: string, at: ConditionWhere, read: ConditionRead): string {
    const not = /^not\s+(.+)$/s.exec(c);
    if (not) { return `not ${this.part(not[1]!, at, read)}`; }
    if (this.enclosed(c)) { return `(${this.either(c.slice(1, -1).trim(), at, read)})`; }
    const own = this.phrase(c, at);
    if (!own) { read.written++; read.parts.push(c); return c; }
    read.phrased++;
    return this.split(own, 'and').length > 1 || this.split(own, 'or').length > 1 ? `(${own})` : own;
  }
  // Whether a part is one parenthesis, its first bracket closed by its last.
  private static enclosed(c: string): boolean {
    if (!c.startsWith('(') || !c.endsWith(')')) { return false; }
    let depth = 0;
    for (let i = 0; i < c.length; i++) {
      if (c[i] === '(') { depth++; } else if (c[i] === ')') { depth--; }
      if (depth === 0 && i < c.length - 1) { return false; }
    }
    return true;
  }
  private static phrase(c: string, at: ConditionWhere): string | undefined {
    for (const m of at.phrases.matches(c, 'condition')) {
      const values = this.values(m, at);
      if (values) { return MercyPhrases.meant(m.phrase, values); }
    }
    return undefined;
  }
  private static values(m: PhraseMatch, at: ConditionWhere): Record<string, string> | undefined {
    const values: Record<string, string> = {};
    for (const hole of m.phrase.holes) {
      const value = hole.name === 'who' ? at.who : hole.name === 'here' ? at.here
        : this.value(hole.type, m.words[hole.name], at);
      if (value === undefined) { return undefined; }
      values[hole.name] = value;
    }
    // A state is one of its own thing's.
    const thing = m.phrase.holes.find(h => h.type === 'thing'), state = m.phrase.holes.find(h => h.type === 'state');
    if (thing && state && !at.names.states.get(values[thing.name]!)?.has(values[state.name]!)) { return undefined; }
    return values;
  }
  private static value(type: string, words: string | undefined, at: ConditionWhere): string | undefined {
    if (words === undefined) { return undefined; }
    const w = words.trim();
    switch (type) {
      case 'person': case 'group': return this.pronoun(w, at) ?? at.names.person(w);
      case 'place': return at.names.place(w);
      case 'thing': return at.names.thing(w);
      case 'entity': return at.names.id(w) ?? at.names.thing(w) ?? at.names.place(w);
      case 'state': {
        const id = w.toLowerCase().replace(/[- ]/g, '_');
        return [...at.names.states.values()].some(s => s.has(id)) ? id : undefined;
      }
      case 'fact': return at.names.among('facts', w);
      case 'Relation': return at.names.among('flags', w);
      case 'Query': return at.names.among('queries', w);
      case 'measure': return at.names.among('measures', w);
      case 'integer': return /^\d+$/.test(w) ? w : undefined;
      case 'kind': case 'event': return /^[a-z]\w*$/.test(w) ? w : undefined;
      default: return undefined;
    }
  }
  // "she", "he" or "they": whom the page is with, where that is their pronoun.
  private static pronoun(words: string, at: ConditionWhere): string | undefined {
    const said = words.toLowerCase();
    if (!at.with || !['she', 'he', 'they'].includes(said)) { return undefined; }
    const own = at.names.pronouns.get(at.with);
    return !own || own.toLowerCase() === said ? at.with : undefined;
  }
  // A condition cut at a word (`and`, `or`) where it stands outside parentheses and strings.
  static split(text: string, word: 'and' | 'or'): string[] {
    const out: string[] = [], at = new RegExp(`^\\s+${word}\\s+`);
    let depth = 0, from = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i]!;
      if (c === '"') { i = text.indexOf('"', i + 1); if (i < 0) { break; } continue; }
      if (c === '(') { depth++; } else if (c === ')') { depth--; }
      const m = depth === 0 && /\s/.test(c) ? at.exec(text.slice(i)) : null;
      if (m) { out.push(text.slice(from, i).trim()); i += m[0].length - 1; from = i + 1; }
    }
    out.push(text.slice(from).trim());
    return out.filter(Boolean);
  }
}
