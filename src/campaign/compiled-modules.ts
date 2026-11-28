import { Costs } from '../costs';
import { ParseCache } from '../lang/parse-cache';
import { TextHash } from '../lang/text-hash';
import type { VocabularyContext, ReadAmong, KindReads } from '../lang';

// A module's own files compiled: read each among the kinds its files declare, joined, and its names that the shared
// rules name too made its own (see ModuleBundle.loading). What that comes to depends on nothing but the texts, the
// shared rules it is read beside, and what reading them asked of the kinds already in the catalogs (each name with
// what it stood for then: Vocabularies.reading); so it is kept by those,
// in the process and wherever the process keeps its parses (ParseCache.store: on disk, or the browser's IndexedDB),
// and a module installed again (the same adventure in another world, a country's site read again) is not read,
// joined and shadowed again file by file (compile-once-plan.md step 1).
// Kept never changed: each taking is its own copy, which installing it changes (its company sized, the canon given).
// The language's module, as its parse cache gives it.
type Module = NonNullable<ReturnType<typeof ParseCache.get>>;
export interface Compiled {
  module: Module;
  // The id its first file declares (its seed is drawn by it), and what lint says of its shadowed names.
  id: string; told: string[];
  // Its own files, as the loading that compiled it named them (where its semantic records say they were written).
  files?: string[];
}
export class CompiledModules {
  private static readonly kept = new Map<string, ReadAmong<Compiled>[]>();
  // How many compiled modules are kept; fewer where many different worlds are started (test/support/lean-caches).
  static keptMost = 64;
  private static readonly editions = new Map<string, string>();
  // The shared rules' edition: their texts, hashed once for each set of them.
  static edition(rules: readonly string[]): string {
    const all = rules.join('\u0001');
    let edition = this.editions.get(all);
    if (!edition) {
      if (this.editions.size > 8) { this.editions.clear(); }
      edition = TextHash.of(all); this.editions.set(all, edition);
    }
    return edition;
  }
  // Taken before the module's own files would be read: its texts and the rules' edition; each compiled reading of
  // them kept by what it read (get). Each text by its hash (TextHash), not itself: the key had joined every file of
  // the module, so that each module kept held its sources again, 4.9 million characters at an s0 start, most of them
  // two bytes wide (OR-1742), and the disk's store hashed the whole key again for its path.
  static key(context: VocabularyContext, edition: string, texts: readonly string[]): string {
    return `\u0004compiled\u0000${context.id}\u0000${context.verbKey}\u0000${edition}\u0000${
      texts.map(t => TextHash.of(t)).join('\u0001')}`;
  }
  // The module compiled before, its own kinds put back in the catalogs as reading it would have put them: a copy, or,
  // shared, the one kept, for a caller that writes nothing of it (ModuleBundle.loading, which copies only what it
  // changes: the company's size, the canon's entities given it; test/small/frozen-modules: AX-04).
  // size: what its texts come to, for the costs (its key is their hashes).
  static get(context: VocabularyContext, key: string, shared = false, size = key.length): Compiled | undefined {
    const known = this.kept.get(key), variants = known ?? this.stored(key);
    // Read from a store that copies (the disk's), it is this caller's own, and not kept in the process again: kept,
    // each world's compiled modules stayed in the heap for a world that might install them again, 28 MB of an s0
    // start's 166 for 85 ms of reads on another life's start (OR-2280).
    if (variants && !known && !ParseCache.store?.copies) { this.remember(key, variants); }
    const kept = context.kept(variants)?.value;
    if (!kept?.module) { return undefined; }
    Costs.note('compiled kept', 0, { bytes: size });
    context.install(kept.module.catalog);
    return shared ? kept : structuredClone(kept);
  }
  // The module compiled before, its semantic records said to be of this loading's own files: kept by its texts, it
  // was compiled by whatever read them first, wherever it found them (one source names a country's files absolutely,
  // another from where it runs), and a record had kept the first one's (the AX-04 harness, red on CI's kept store:
  // wren's situations filed under world-wren/region/company.kyr against /home/runner/…/world-wren/region/company.kyr).
  static filed(compiled: Compiled, files: readonly string[]): Module {
    const m = compiled.module, was = new Map((compiled.files ?? []).map((f, i) => [f, files[i]]));
    if (!m.semantic?.some(r => r.span?.file !== undefined && was.get(r.span.file) !== r.span.file)) { return m; }
    return { ...m, semantic: m.semantic.map(r => {
      const file = r.span?.file === undefined ? undefined : was.get(r.span.file);
      return file === undefined ? r : { ...r, span: { ...r.span!, file } };
    }) };
  }
  // Given a store that copies, written out as it is (the store's writing is its copy, made before the caller changes
  // it) beside the readings it keeps already, and kept nowhere else; otherwise a copy kept, in the process and the
  // store.
  static set(context: VocabularyContext, key: string, compiled: Compiled, reads: KindReads) {
    const store = ParseCache.store;
    if (store?.copies) {
      store.set(key, context.keep(this.stored(key), { value: compiled, reads }) as unknown as Module);
      return;
    }
    const variants = context.keep(this.kept.get(key), { value: structuredClone(compiled), reads });
    this.remember(key, variants);
    store?.set(key, variants as unknown as Module);
  }
  private static stored(key: string): ReadAmong<Compiled>[] | undefined {
    const stored = ParseCache.store?.get(key) as unknown;
    return Array.isArray(stored) ? stored as ReadAmong<Compiled>[] : undefined;
  }
  private static remember(key: string, variants: ReadAmong<Compiled>[]) {
    this.kept.delete(key);
    if (this.kept.size >= CompiledModules.keptMost) { this.kept.delete(this.kept.keys().next().value!); }
    this.kept.set(key, variants);
  }
}
