import { KyrScan, type Conjunct, type Declared, type Statement } from './scan';
import { KyrNames, type Corpus } from './names';

// What the census finds: a place in the corpus where the language now says a thing more plainly (the owner, 28
// November: "modernizing old Kyr code if things could be expressed more nicely").
//   once:   a Rule that asserts a flag its own condition denies, nothing else writing or reading it: `once` says it
//           (not where a template writes several such rules over one flag, the first of them to go shutting the rest)
//   double: a latch written by hand beside one the language keeps already (a Rule written once, an Event)
//   pair:   two Rules of one file, the same condition but for one test and its not, and the same words, anchor and
//           lesson (only what they change differs): one rule with `If` in its changes (OR-1841), as each is
//   legacy: a directed traversal fact the lint calls legacy (route, gate, …: a Passage now)
// Each is ready (the census can write it so) or left, with why.
export type Kind = 'once' | 'double' | 'pair' | 'legacy';
export interface Found {
  kind: Kind; file: string; line: number; id: string; latch?: string; left?: string;
  // What a conversion rewrites: the latch's conjunct and its assertion, and its declaration.
  // The latch's and the rule's names as the source writes them (a template's placeholders and all).
  source?: { latch: string; id: string };
  edit?: { rule: Declared; conjunct: Conjunct; assert: Statement; relation?: Declaration };
}
export interface Declaration { file: string; from: number; to: number }
export class KyrCensus {
  static readonly legacy = ['route', 'gate', 'hazardPassage', 'climbingPassage', 'informedPassage', 'footway'];
  static run(root = '.'): Found[] {
    return this.census(KyrNames.corpus(root), n => KyrNames.named(n, root), KyrNames.scripted(root));
  }
  // One text's census, as though it were the corpus and nothing outside it named anything.
  static found(file: string, text: string): Found[] {
    return this.census([{ file, text, masked: KyrScan.masked(text) }], () => false);
  }
  private static census(corpus: Corpus[], named: (source: string) => boolean, scripts: Corpus[] = []): Found[] {
    const out: Found[] = [], counts = KyrNames.counts(corpus, scripts);
    for (const c of corpus) {
      const declared = KyrScan.declarations(c.text);
      for (const d of declared) { out.push(...this.latches(c, d, { counts, named, corpus })); }
      out.push(...this.pairs(c, declared), ...this.legacies(c));
    }
    return out;
  }
  private static line(text: string, at: number): number { return text.slice(0, at).split('\n').length; }
  // A flag its own condition denies and its body asserts, by the same arguments, each constant.
  private static latches(c: Corpus, d: Declared, by: { counts: ReturnType<typeof KyrNames.counts>;
    named: (source: string) => boolean; corpus: Corpus[] }): Found[] {
    const { counts, named, corpus } = by;
    if (!d.plain) { return []; }
    const out: Found[] = [];
    for (const conjunct of d.conjuncts) {
      const not = conjunct.text.match(/^not (\w+)(?: ?\(([^()?]*)\))?$/);
      if (!not || not[1] === 'knows') { continue; }
      const [name, args = ''] = [not[1]!, (not[2] ?? '').replace(/\s/g, '')];
      const assert = d.body.find(s => {
        const a = s.text.match(/^Assert (\w+)(?: ?\(([^()]*)\))? ?\.$/);
        return a && a[1] === name && (a[2] ?? '').replace(/\s/g, '') === args;
      });
      const uses = counts.uses.get(name) ?? 0, declared = counts.declared.get(name) ?? 0;
      if (!assert || uses - declared !== 2 || declared > 1) { continue; }
      const kind: Kind = d.once || d.latches ? 'double' : 'once';
      const source = c.text.slice(conjunct.from, conjunct.to).replace(/^not\s+/, '').replace(/\s*\(.*$/s, '');
      const id = c.text.slice(d.at.from, d.when.from).match(/^(?:Rule|Event)\s+(\S+)/)![1]!;
      if (kind === 'once' && this.shared(id, c.text.slice(conjunct.from, conjunct.to))) { continue; }
      const found: Found = { kind, file: c.file, line: this.line(c.text, d.at.from), id: d.id, latch: name,
        source: { latch: source, id } };
      const left = this.left(c, d, { kind, named: named(source), args, assert });
      const relation = [c, ...corpus.filter(x => x !== c)].map(x => this.relation(x, name)).find(r => r);
      out.push({ ...found, ...left ? { left } : {},
        edit: { rule: d, conjunct, assert, ...relation ? { relation } : {} } });
    }
    return out;
  }
  // Whether a rule a template writes several of, its id made with a placeholder, denies a flag made with none of it:
  // one flag for them all. Each done once would be done as often as there are rules (OR-12185: the innkeeper says "by
  // your boots" of one ruin in a country, not of each).
  private static shared(id: string, denied: string): boolean {
    return (id.match(/\{\w+\}/g) ?? []).some(p => !denied.includes(p));
  }
  // Why a latch is left as it is written, if it is.
  private static left(c: Corpus, d: Declared, by: { kind: Kind; named: boolean; args: string; assert: Statement })
    : string | undefined {
    if (by.named) { return 'named outside the corpus (a spec, a replay or the engine reads it)'; }
    if (by.kind !== 'once' || d.kind !== 'Rule' || !d.anchor || d.anchor.word === 'within' || this.waits(c, d)) {
      return undefined;
    }
    if (d.teaches) {
      return 'teaches what is heard at a place, wherever the company is: once, the lint advises it be latched on what '
        + 'it teaches (BOF-27), which would change when it is told';
    }
    const others = d.body.filter(s => s !== by.assert), lint = ['at', 'beside'].includes(d.anchor.word);
    if (lint && !d.anchor.heard && by.args.split(',')[0] === 'party' && !others.some(s => /\(\s*party\b/.test(s.text))) {
      return 'anchored at a place, it is done wherever the company is and its latch is all that reaches the company: '
        + 'the lint\'s anchor advice reads that latch, and would fall silent on a rule used up unheard (OR-2263)';
    }
    return undefined;
  }
  // Whether a rule anchored at a place waits for the company there, as CampaignLint reads it.
  private static waits(c: Corpus, d: Declared): boolean {
    const place = d.anchor!.place, when = c.masked.slice(d.when.from, d.when.to);
    return /\b(at|together)\(\s*party\b/.test(when) || new RegExp(`[(,]\\s*${place}\\s*[,)]`).test(when);
  }
  // A flag's declaration, `Relation name(…).`, in a file of the corpus.
  private static relation(c: Corpus, name: string): Declaration | undefined {
    if (!c.masked.includes(name)) { return undefined; }
    const m = new RegExp(`(?<![\\w.])Relation\\s+${name}(?![\\w])[^.\\n]*\\.`).exec(c.masked);
    return m ? { file: c.file, from: m.index, to: m.index + m[0].length } : undefined;
  }
  // Two Rules of a file, the same condition but for one conjunct and its not.
  private static pairs(c: Corpus, declared: Declared[]): Found[] {
    const keyed = new Map<string, { d: Declared; negated: boolean }[]>(), out: Found[] = [];
    for (const d of declared.filter(x => x.kind === 'Rule' && x.plain && x.conjuncts.length > 1)) {
      const texts = d.conjuncts.map(k => k.text);
      for (const [i, t] of texts.entries()) {
        const negated = /^not /.test(t), base = t.replace(/^not \((.*)\)$/, '$1').replace(/^not /, '');
        const key = [...texts.slice(0, i), ...texts.slice(i + 1)].sort().join(' & ') + ' | ' + base
          + ' | ' + this.said(c, d);
        keyed.set(key, [...keyed.get(key) ?? [], { d, negated }]);
      }
    }
    const seen = new Set<string>();
    for (const list of keyed.values()) {
      for (const a of list.filter(x => !x.negated)) {
        for (const b of list.filter(x => x.negated && x.d !== a.d)) {
          const id = `${a.d.id} / ${b.d.id}`;
          if (seen.has(id)) { continue; }
          seen.add(id);
          out.push({ kind: 'pair', file: c.file, line: this.line(c.text, a.d.at.from), id, left: this.split(c, a.d, b.d) });
        }
      }
    }
    return out;
  }
  // Why a pair is left as two (OR-1842): as one rule its branches would be read under so many conditions, the depth
  // of the If it writes already and one more. Three deep is a ladder flattened, not plainer; at two or one it is merged
  // by hand where the one rule fires wherever one of the two did and never again as its split turns, no rule between
  // them reads what the merge moves past it, and no guard reads what a branch above it writes.
  private static split(c: Corpus, a: Declared, b: Declared): string {
    const guards = [a, b].flatMap(d => [...c.masked.slice(d.when.to, d.at.to).matchAll(/\bIf\b(.*?)(?:,|\{)/g)]);
    const deep = 1 + Math.max(0, ...guards.map(g => g[1]!.split(/\band\b/).length));
    return deep >= 3 ? `as one rule its branches would be read under ${deep} conditions: a ladder flattened, not `
      + 'plainer (OR-1842)'
      : 'to be merged by hand: one rule firing wherever one of the two did and never again as its split turns, no rule '
      + 'between them reading what the merge moves past it, no guard reading what a branch above it writes (OR-1842)';
  }
  // What a rule says and where, as written: its anchor, its words and what it teaches.
  private static said(c: Corpus, d: Declared): string {
    const open = c.masked.indexOf('{', d.when.to);
    const anchor = c.text.slice(d.at.from, d.when.from).replace(/^Rule\s+\w+/, '');
    return (anchor + c.text.slice(d.when.to, open)).replace(/\bonce\b/, '').replace(/\s+/g, ' ').trim();
  }
  private static legacies(c: Corpus): Found[] {
    const re = new RegExp(`(?<![\\w.])(${this.legacy.join('|')})\\(`, 'g');
    return [...c.masked.matchAll(re)].map(m => ({ kind: 'legacy' as const, file: c.file,
      line: this.line(c.text, m.index), id: m[1]!, left: 'a directed traversal fact: write a Passage' }));
  }
}
