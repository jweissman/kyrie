import { SymbolTable, CheckedActions, VocabularyContext, type Module, type SymbolDeclaration } from 'kyr-lang';

// The symbol table's reads of an installed module, held to the compiler's (OR-1371): for each act, rule and observation
// the compiler checked, the kinds, functions and entities its check looked up (CheckedActions.noted) against those the
// table says it reads (SymbolTable.reads). Read by scripts/performance/hex-reads.ts and test/small/symbol-reads.
export interface ReadsParity { out: { compared: number; same: number; tableOnly: number; compilerOnly: number;
  examples: string[] } }
export class SymbolReads {
  static readonly compared = new Set(['kind', 'relation', 'measure', 'query', 'entity', 'person']);
  static table(module: Module): SymbolTable {
    return SymbolTable.of(VocabularyContext.none, { shared: [], modules: [{ id: 'world', files: [{ module, file: 'world' }] }] });
  }
  // What an element's check looked up, as the table names it (`kind:place`, `function:at`, `entity:t__vault`).
  static noted(notes: readonly string[]): Set<string> {
    return new Set(notes.flatMap(n => {
      const [q, a, b, c] = n.split(' ');
      if (q === 'k') { return a === 'entity' ? [] : [`kind:${a}`]; }
      if (q === 't') { return b ? [`entity:${a}`] : []; }
      return q === 's' && c !== undefined && ['p', 'r', 'm'].includes(a!) ? [`function:${b}`] : [];
    }));
  }
  static named(read: readonly SymbolDeclaration[]): Set<string> {
    return new Set(read.filter(d => this.compared.has(d.namespace)).map(d => `${['relation', 'measure', 'query']
      .includes(d.namespace) ? 'function' : d.namespace === 'person' ? 'entity' : d.namespace}:${d.name}`));
  }
  // The table's reads against the compiler's, element by element (those the compiler kept a check of).
  static parity(module: Module, reads: ReadonlyMap<string, readonly SymbolDeclaration[]>): ReadsParity['out'] {
    const out = { compared: 0, same: 0, tableOnly: 0, compilerOnly: 0, examples: [] as string[] };
    const elements = [...module.actions.map(e => ['act', e] as const), ...(module.rules ?? []).map(e => ['rule', e] as const),
      ...(module.observations ?? []).map(e => ['observation', e] as const)];
    for (const [namespace, e] of elements) {
      const notes = CheckedActions.noted(e);
      if (!notes) { continue; }
      const compiled = this.noted(notes), read = this.named(reads.get(`world:${namespace}:${e.id}`) ?? []);
      const only = [...read].filter(x => !compiled.has(x)), missed = [...compiled].filter(x => !read.has(x));
      out.compared++;
      if (!only.length && !missed.length) { out.same++; continue; }
      if (only.length) { out.tableOnly++; }
      if (missed.length) { out.compilerOnly++; }
      if (out.examples.length < 8) { out.examples.push(`${namespace}:${e.id} table+${only.join(',')} compiler+${missed.join(',')}`); }
    }
    return out;
  }
}
