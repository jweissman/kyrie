import type { Module } from './module';
import type { VocabularyContext, ReadAmong } from './vocabulary';
import { Caches } from './caches';

// What has been parsed, kept: in the process, the last few dozen texts (the same shared rules come again and again),
// and, where the process has a file system, on disk between processes (see ParseStore). Parsing is the costliest part
// of loading a campaign. A text is kept by its hash (KeptParses.key), and each of its parses by what the reading asked
// of the kinds it was read among (Vocabularies.reading): one read while another campaign's kinds were in the catalogs
// (Kind figurine like dreg_ox, or like a token worth 9 where it is worth 1) is not taken for one read among others
// (the review's H7; the compilation-context review of 26 November). On disk too: a text's few parses are kept
// together.

// Where a process keeps what it parsed between runs, the language's one port to a store (platform-separation.md,
// stage 2): the package reads and writes nothing itself. A process's composition root fills it, or leaves it empty and
// keeps parses only in memory: a process with a file system with its directory of parses (the runtime's ParseStore,
// given by NodeBundleSource), the browser with IndexedDB (web/engine/parse-keep.ts). Under a text's key, its parses
// (each with what it read), and under keys of their own, what else the language keeps there (TemplateShapes).
export interface ParseStorage {
  get(key: string): Module | undefined;
  set(key: string, module: Module): void;
  // What the store is given is written out at once and what it gives is read back afresh (the disk's: v8's
  // serialization), so that what is read from it is the reader's own, and what is given it needs no copy and no
  // keeping in the process besides (CompiledModules; OR-2280).
  copies?: boolean;
  // The edition of the language that reads it: a hash of the language's sources on disk (ParseStore), the build's stamp
  // in the browser (ParseKeep). What is kept under a key computed here (a scene's lowering: KeptLowerings) carries it,
  // so that a change to the code that made it is never handed what the old code made.
  edition?: string;
  // The root its files lie within (ParseStore's), by which what is kept of a script is keyed (KeptFiles.within).
  root?: string;
}
export class ParseCache {
  // Under the caches' budget (Caches), each text's parses weighed as a parse is held (Caches.parse), by the text's
  // length (its key is its hash, which says nothing of it).
  private static readonly parsed = Caches.make<string, { variants: ReadAmong<Module>[]; size: number }>({
    name: 'parses', layer: 'kyr', scope: 'process', weigh: ParseCache.weight });
  // Weighed by what each parse holds (Caches.sized): by its text's length (Caches.parse) the walk's parses had been
  // weighed at 0.9 MB and let go 13 MB when cleared (entered-1223), a scene's few lines read into many entities.
  private static weight(this: void, _: string, kept: { variants: ReadAmong<Module>[]; size: number }): number {
    return Caches.sized(kept.variants);
  }
  // Where a process keeps what it parsed between runs, when its composition root gives one (see ParseStorage).
  static store?: ParseStorage;
  // Where what a parse cost is noted, when the process counts it: the runtime's Costs, which gives itself here as it
  // is loaded (src/costs.ts), so that the language counts nothing of its own and imports none of the runtime.
  static costs?: { note(stage: 'parse' | 'parse kept' | 'parse match' | 'parse lower' | 'parse clone' | 'parse store',
    ms: number, o: { bytes: number }): void };
  // The module remembered for a key, as it was parsed: the one kept, not a copy, so a caller that may change it copies
  // it first (ModuleParser.parse does).
  // Of the parses kept for a key, the one good among the kinds now, its reads noted (Vocabularies.kept).
  // size: the text's length, which the cache is kept by (a key is a text's hash: KeptParses.key).
  static get(context: VocabularyContext, key: string, size = key.length): Module | undefined {
    const known = this.parsed.get(key)?.variants, variants = known ?? this.variants(key), kept = context.kept(variants);
    if (kept) { this.costs?.note('parse kept', 0, { bytes: size }); }
    // Those from the store remembered even where none is good now, for the parse kept beside them (set); but not
    // those from a store that copies, which are the reader's own and read again from it: kept, they had been 12.5 MB
    // of an s0 start's heap, for nine reads of the disk (OR-2281).
    if (variants && (kept || !known) && !this.store?.copies) { this.remember(key, variants, size); }
    return kept?.value;
  }
  private static variants(key: string): ReadAmong<Module>[] | undefined {
    const stored = this.store?.get(key) as unknown;
    return Array.isArray(stored) ? stored as ReadAmong<Module>[] : undefined;
  }
  // What a parse cost (see Costs): the text's length, and the time taken.
  // bytes: the text's UTF-8 size, where the parser gives it (the key's length had been taken for it).
  // reads: what the reading asked of the vocabulary (see Vocabularies.reading).
  // size: the text's length (see get).
  static set(context: VocabularyContext, key: string, reading: ReadAmong<Module>,
    measure: { ms?: number; bytes?: number; size?: number } = {}) {
    const { ms = 0, size = key.length, bytes = size } = measure;
    this.costs?.note('parse', ms, { bytes });
    const cloned = performance.now(), copies = this.store?.copies;
    // Given a store that copies, its writing is the copy (made before the caller changes what it parsed), and the
    // readings it holds already are kept beside it.
    const variants = copies ? context.keep(this.variants(key), reading)
      : context.keep(this.parsed.peek(key)?.variants, { value: structuredClone(reading.value), reads: reading.reads });
    if (!copies) { this.remember(key, variants, size); }
    const stored = performance.now();
    this.store?.set(key, variants as unknown as Module);
    this.costs?.note('parse clone', stored - cloned, { bytes });
    this.costs?.note('parse store', performance.now() - stored, { bytes });
  }
  // Kept by how much they hold, not how many: a drawn country is some thirty texts of a megabyte and a half between
  // them, and its world a hundred and fifty, so that a count of ninety-six had let the country's go while the rest of
  // its world was read, and its start parsed the country again (3.5 s of a cold set-out's 7.3: OR-121). The most
  // recently asked for are kept, under the caches' one budget (Caches.budget, which the host sets: OR-7971).
  private static remember(key: string, variants: ReadAmong<Module>[], size: number) {
    this.parsed.set(key, { variants, size });
  }
}
