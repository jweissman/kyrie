import type { Module } from './module';

// Where each of a module's names was declared, recorded as the module is made of its declarations (ModuleMade), by
// the lowering itself and never by a second reading of its text: the symbol table's ground (SymbolTable; OR-700,
// doc/history/reviews/kyr-symbol-table-proposal-2026-11-27.md (archived: docs-archive-2026-12-28), increment 2). Kept
// with the parse, and so with a parse
// kept and copied (ParseCache), whole or a declaration at a time (DeclarationParses) alike; a module of several files
// joined, or installed, keeps none (ModuleBundle.joined; a save keeps none: SemanticRecords.unwritten).
export type SymbolNamespace = 'entity' | 'person' | 'relation' | 'measure' | 'query' | 'kind' | 'act' | 'rule'
  | 'observation' | 'objective' | 'pursuit' | 'verb' | 'staging';
// One declaration of the text: its field (person, passage, relation…), where it begins by the character, and its
// line and column; or a value a generator declared (ModuleSource), which has no line of the text, but the generator
// and construct that made it, and where its line would have been; and where its author wrote it, where a tool had
// that kept (Provenance.authored).
export interface SiteSpan {
  field: string; at: number; end?: number; line?: number; column?: number; generator?: string; authored?: Authored;
}
// The file and line an author edits.
export interface Authored { file: string; line: number }
// A name declared, the declaration it came of (an index into spans), and whether it is that declaration's own name or
// one its lowering made (a Person's acts, a once Rule's latch).
export interface DeclaredSite { namespace: SymbolNamespace; name: string; span: number; lowered: boolean }
// facts: for each of the module's initial facts, the declaration that wrote it (an index into spans), -1 for none.
export interface Sites {
  spans: SiteSpan[]; declared: DeclaredSite[]; facts: number[];
  signatureTypes?: { index: number; spans: SiteSpan[] }[];
  references?: Record<number, SiteSpan>;
}
type Counts = Record<SymbolNamespace | 'initial', number>;
// What a module's list holds: what each is named by, its id or its name, or (a kind) itself.
type Named = string | { id?: string; name?: string };

export class DeclarationSites {
  // Where a module keeps what is declared in each namespace, and by what each there is named.
  private static readonly lists: readonly [SymbolNamespace, keyof Module, 'id' | 'name'][] = [
    ['entity', 'entities', 'id'], ['person', 'people', 'id'], ['relation', 'relations', 'name'],
    ['measure', 'measures', 'name'], ['query', 'queries', 'name'], ['kind', 'kinds', 'name'], ['act', 'actions', 'id'],
    ['verb', 'verbs', 'name'], ['rule', 'rules', 'id'], ['observation', 'observations', 'id'],
    ['objective', 'objectives', 'id'], ['pursuit', 'pursuits', 'id'], ['staging', 'stagings', 'id']];
  private readonly spans: SiteSpan[] = [];
  private readonly declared: DeclaredSite[] = [];
  private readonly facts: number[] = [];
  private readonly signatureTypes: NonNullable<Sites['signatureTypes']> = [];
  constructor(private readonly module: Module) {}
  // What a declaration adds to the module while it is declared, told it came of that declaration (primary: its own
  // name, where it has one).
  during(span: SiteSpan, primary: string | undefined, types: { at: number; end: number }[] | undefined,
    declare: () => void): void {
    const before = this.counts(), i = this.spans.push(span) - 1;
    declare();
    this.since(before, (_ns, name) => ({ span: i, lowered: primary !== undefined && name !== primary }));
    if (span.field === 'relation' && primary && types) {
      this.signatureTypes.push({ index: before.relation,
        spans: types.map(t => ({ field: span.field, at: span.at + t.at, end: span.at + t.end })) });
    }
  }
  // What one step adds for many declarations at once (a module's own kinds, all declared before the rest): each name
  // told the declaration whose own it is, by name; a fact, the declaration its first argument names.
  together(spans: { span: SiteSpan; name: string }[], declare: () => void): void {
    const before = this.counts();
    const by = new Map(spans.map(s => [s.name, this.spans.push(s.span) - 1]));
    for (const s of spans) { this.declared.push({ namespace: 'kind', name: s.name, span: by.get(s.name)!, lowered: false }); }
    declare();
    this.since(before, (_ns, name) => {
      const span = by.get(name);
      return span === undefined ? undefined : { span, lowered: true };
    });
  }
  // The sites recorded, each declaration's line and column read off the text it was written in.
  finish(text: string, references: { index: number; span: SiteSpan }[] = []): Sites {
    const starts = DeclarationSites.lines(text);
    for (const s of [...this.spans, ...this.signatureTypes.flatMap(t => t.spans), ...references.map(r => r.span)]) {
      if (s.generator) { continue; }
      const line = DeclarationSites.line(starts, s.at);
      s.line = line + 1; s.column = s.at - starts[line]! + 1;
    }
    while (this.facts.length < this.module.initial.length) { this.facts.push(-1); }
    return { spans: this.spans, declared: this.declared, facts: this.facts,
      ...this.signatureTypes.length ? { signatureTypes: this.signatureTypes } : {},
      ...references.length ? { references: Object.fromEntries(references.map(r => [r.index, r.span])) } : {} };
  }
  private since(before: Counts,
    of: (ns: SymbolNamespace, name: string) => { span: number; lowered: boolean } | undefined) {
    // Each list read from where it had come to, and only where it has grown: named whole at every declaration, a long
    // file's had been read through as many times as it has declarations.
    const m = this.module;
    for (const [namespace, list, by] of DeclarationSites.lists) {
      const all = m[list] as readonly Named[] | undefined ?? [];
      for (let i = before[namespace]; i < all.length; i++) {
        const one = all[i]!, name = typeof one === 'string' ? one : one[by]!, site = of(namespace, name);
        if (site) { this.declared.push({ namespace, name, ...site }); }
      }
    }
    while (this.facts.length < before.initial) { this.facts.push(-1); }
    for (const fact of m.initial.slice(before.initial)) {
      this.facts.push(of('entity', fact.call.args[0] ?? '')?.span ?? -1);
    }
  }
  private counts(): Counts {
    const m = this.module, counts = { initial: m.initial.length } as Counts;
    for (const [namespace, list] of DeclarationSites.lists) {
      counts[namespace] = (m[list] as readonly Named[] | undefined)?.length ?? 0;
    }
    return counts;
  }
  // Where each line of a text begins.
  private static lines(text: string): number[] {
    const starts = [0];
    for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) { starts.push(i + 1); }
    return starts;
  }
  private static line(starts: number[], at: number): number {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid]! <= at) { lo = mid; } else { hi = mid - 1; }
    }
    return lo;
  }
  // A declaration's own name, where its field says one.
  // A declaration's own name, where its lowering makes others beside it; a macro's use has none of its own (''): every
  // name its expansion declares is lowered from it (MacroUses), its id the rule's it names included.
  static primary(field: { field: string; value: unknown }): string | undefined {
    return field.field === 'use' ? '' : this.named(field.value);
  }
  static named(value: unknown): string | undefined {
    if (typeof value === 'string') { return value; }
    const v = value as { id?: unknown; name?: unknown } | undefined;
    return typeof v?.id === 'string' ? v.id : typeof v?.name === 'string' ? v.name : undefined;
  }
}
