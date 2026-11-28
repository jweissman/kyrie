// A light reading of Kyr's text for the modernity census (scripts/kyr-modern.ts): the declarations that may latch,
// read where they are written, so that a conversion can rewrite them in place. Not the parser (src/lang): a template
// (.kyrt) does not parse until it is filled, and the census reads both alike. Comments and the words of strings are
// blanked and a template's placeholders made names of the same length ({s} is _s_), so every offset is the source's.
export interface Span { from: number; to: number }
export interface Conjunct extends Span { text: string }
export interface Statement extends Span { text: string }
export interface Declared {
  // Rule, Event or Topic (an act said in conversation), and its id.
  kind: 'Rule' | 'Event' | 'Topic'; id: string; at: Span;
  // The condition (a Rule's and an Event's when, a Topic's Requires), split at its top-level ands; or, where it has a
  // top-level or, kept whole and never split.
  when: Span; conjuncts: Conjunct[]; plain: boolean;
  // Whether it is written once (a Rule's `once`; an Event and a Topic put once always latch).
  once: boolean; latches: boolean;
  // Its changes, the statements of its body (an Event's then, a Topic's On discuss), and where `once` would go.
  body: Statement[]; onceAt: number; says: boolean; teaches?: string;
  // Where its words are anchored (at, near, beside, within a place), and whether only its words are (heard at).
  anchor?: { word: string; place: string; heard: boolean };
}
export class KyrScan {
  static readonly ident = /[A-Za-z0-9_]/;
  // The text with comments and the words of strings blanked, and placeholders made names, offset for offset.
  static masked(text: string): string {
    let out = '', i = 0;
    while (i < text.length) {
      const c = text[i]!;
      if (c === '"') {
        const end = text.indexOf('"', i + 1), stop = end < 0 ? text.length : end;
        out += '"' + text.slice(i + 1, stop).replace(/[^\n]/g, ' ') + (end < 0 ? '' : '"');
        i = stop + 1;
      } else if (c === '/' && text[i + 1] === '/') {
        const end = text.indexOf('\n', i), stop = end < 0 ? text.length : end;
        out += ' '.repeat(stop - i); i = stop;
      } else { out += c; i++; }
    }
    return out.replace(/\{(\w+)\}/g, (_m, w: string) => `_${w}_`);
  }
  // The offset of the bracket closing the one at `open`, in masked text.
  static closing(m: string, open: number): number {
    const [o, c] = m[open] === '(' ? ['(', ')'] : ['{', '}'];
    let depth = 0;
    for (let i = open; i < m.length; i++) {
      if (m[i] === o) { depth++; } else if (m[i] === c && --depth === 0) { return i; }
    }
    return m.length;
  }
  // The next top-level word among `stops` from `from` (outside brackets), or `{`; -1 if none before `limit`.
  static until(m: string, from: number, stops: string[], limit = m.length): { at: number; word: string } {
    let depth = 0;
    for (let i = from; i < limit; i++) {
      const c = m[i]!;
      if (c === '(') { depth++; continue; }
      if (c === ')') { depth--; continue; }
      if (depth) { continue; }
      if (c === '{' || c === '.') { return { at: i, word: c }; }
      if (this.ident.test(m[i - 1] ?? ' ')) { continue; }
      const word = stops.find(w => m.startsWith(w, i) && !this.ident.test(m[i + w.length] ?? ' '));
      if (word) { return { at: i, word }; }
    }
    return { at: -1, word: '' };
  }
  // A condition split at its top-level ands, each conjunct trimmed; plain is false where a top-level or joins it.
  static conjuncts(m: string, when: Span): { conjuncts: Conjunct[]; plain: boolean } {
    const parts: Conjunct[] = [];
    let start = when.from, depth = 0, plain = true;
    for (let i = when.from; i < when.to; i++) {
      const c = m[i]!;
      if (c === '(') { depth++; } else if (c === ')') { depth--; }
      if (depth || this.ident.test(m[i - 1] ?? ' ')) { continue; }
      const word = ['and', 'or'].find(w => m.startsWith(w, i) && !this.ident.test(m[i + w.length] ?? ' '));
      if (word === 'or') { plain = false; }
      if (word === 'and') { parts.push(this.part(m, start, i)); start = i + 3; }
    }
    parts.push(this.part(m, start, when.to));
    return { conjuncts: parts, plain };
  }
  private static part(m: string, start: number, end: number): Conjunct {
    const raw = m.slice(start, end), lead = raw.length - raw.trimStart().length;
    return { from: start + lead, to: start + lead + raw.trim().length, text: raw.trim().replace(/\s+/g, ' ') };
  }
  // The statements of a body between braces, each ending at its top-level full stop.
  static statements(m: string, open: number, close: number): Statement[] {
    const out: Statement[] = [];
    let start = open + 1, depth = 0;
    for (let i = open + 1; i < close; i++) {
      const c = m[i]!;
      if (c === '(' || c === '{') { depth++; } else if (c === ')' || c === '}') { depth--; }
      if (depth || c !== '.' || /\d/.test(m[i + 1] ?? '')) { continue; }
      const raw = m.slice(start, i + 1), lead = raw.length - raw.trimStart().length;
      out.push({ from: start + lead, to: i + 1, text: raw.trim().replace(/\s+/g, ' ') });
      start = i + 1;
    }
    return out;
  }
  static declarations(text: string): Declared[] {
    const m = this.masked(text), out: Declared[] = [];
    for (const hit of m.matchAll(/(?<![\w.])(Rule|Event)\s+(\w+)\b/g)) {
      const d = this.rule(m, hit.index, hit[1] as 'Rule' | 'Event', hit[2]!);
      if (d) { out.push(d); }
    }
    return out;
  }
  // A Rule or an Event: `Rule id [heard] [at x] when C [once] [says "…" …] [teaches f] { … }`; `Event id at x when C
  // "…" [teaches f] [then { … }]`.
  private static rule(m: string, at: number, kind: 'Rule' | 'Event', id: string): Declared | undefined {
    const head = this.until(m, at, ['when']);
    if (head.word !== 'when') { return undefined; }
    const where = m.slice(at, head.at).match(/\b(at|near|beside|within)\s+(\w+)/);
    const from = head.at + 4, end = this.until(m, from, ['once', 'says', 'teaches', 'then']);
    const stop = kind === 'Event' ? this.eventEnd(m, from) : end.at;
    if (stop < 0) { return undefined; }
    const when = { from, to: kind === 'Event' ? stop : end.at };
    const open = m.indexOf('{', when.to), dot = kind === 'Event' ? this.until(m, when.to, ['then']) : undefined;
    const bodied = kind === 'Rule' || dot?.word === 'then';
    const close = bodied && open >= 0 ? this.closing(m, open) : -1;
    const tail = m.slice(when.to, bodied ? open : this.until(m, when.to, [], m.length).at + 1);
    const teaches = tail.match(/\bteaches\s+(\w+)/)?.[1], heard = /\bheard\b/.test(m.slice(at, head.at));
    return { kind, id, at: { from: at, to: bodied && close >= 0 ? close + 1 : when.to }, when,
      ...this.conjuncts(m, when), once: kind === 'Rule' ? end.word === 'once' : true, latches: kind === 'Event',
      body: bodied && close >= 0 ? this.statements(m, open, close) : [], onceAt: when.to,
      says: /\bsays\b/.test(tail) || kind === 'Event', ...teaches ? { teaches } : {},
      ...where ? { anchor: { word: where[1]!, place: where[2]!, heard } } : {} };
  }
  // An Event's condition ends where its words begin.
  private static eventEnd(m: string, from: number): number {
    let depth = 0;
    for (let i = from; i < m.length; i++) {
      if (m[i] === '(') { depth++; } else if (m[i] === ')') { depth--; } else if (!depth && m[i] === '"') { return i; }
    }
    return -1;
  }
}
