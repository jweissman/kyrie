import { EmptyVocabulary } from './empty-vocabulary';
import type { VerbResolver } from './parse';
import type { SymbolSource } from './symbol-table';

// What the language may ask of the active setting while it reads a module: whether a kind of thing is one the setting
// knows (and its name, and whether it has a use), and what a module's own kinds come to (Kind cart_wheel like wheel,
// Species ash_hound like wolf), made from the kinds they are like and joined to the setting's while the module is in
// play. The language imports no setting: the setting gives itself (src/canon/canon-vocabulary.ts), so Kyr parsed with
// none knows no kinds and says so rather than loading a catalog (the owner, 14 November: parsing a file had drawn in
// all 1 MB of the catalog). What a text is read into still depends on the kinds known as it is read, and a parse is
// kept by what the reading asked of them (Vocabularies.reading), each name with what it stood for then.
export interface Vocabulary {
  readonly id: string;
  fork(): Vocabulary;
  fingerprint(): string;
  kind(id: string): { name: string; use?: unknown } | undefined;
  item(module: string, spec: LocalKindSpec, capabilities: ReadonlySet<string>): KindMade;
  species(module: string, spec: LocalSpeciesSpec): SpeciesMade;
  people(module: string, spec: LocalPeopleSpec): PeopleMade;
  calling(module: string, spec: LocalCallingSpec): CallingMade;
  install(catalog: KindsMade | undefined): void;
  // What a name stands for now, to be compared later: the same for as long as it means the same, '' for a name that
  // is no kind yet; none for one of the setting's own, which means the same whatever a module declares.
  signature(name: string): string | undefined;
  // An ability the setting has, by its id: its name, and why Kyr cannot run it, where it cannot.
  ability(id: string): { name: string; unsupported?: Record<string, string> } | undefined;
}
// A module's own kind of thing, as it declares it: of a category (`is treasure`) or like a kind the setting has
// (`like dagger`), with what it is worth, weighs, grants, teaches, where it is worn and what using it does.
export interface LocalKindSpec {
  id: string; name: string; base: { category?: string; like?: string }; worth?: number; mass?: number;
  description?: string; grants?: string; teaches?: string; slot?: string; use?: string;
}
// A module's own kind of creature, like one the setting has.
export interface LocalSpeciesSpec {
  id: string; name: string; like: string; temperament?: string; description?: string; habitats?: string[];
}
// A module's own people (OR-8713): what a life of it is given, as the perk's words say it (Raise, Grant, Teach), each
// name the setting's to check and its record the setting's to make (src/canon/local-catalog.ts).
export interface LocalPeopleSpec {
  id: string; name: string; playable?: boolean; homeland?: string; nameGroup?: string; description?: string;
  qualities: Record<string, number>; grants: string[]; teaches: string[]; callings: string[]; never: string[];
}
// A module's own calling (OR-8713): the one it is like, and what is its own, as the perk's words say it (Raise, Teach;
// At level n Teach), each name the setting's to check and its record the setting's to make.
export interface LocalCallingSpec {
  id: string; name: string; like: string; playable?: boolean; description?: string;
  qualities: Record<string, number>; teaches: string[]; levels: { level: number; teaches: string[] }[];
}
// What the setting made of a module's own kinds, kept with the module: the language reads only what each is called and
// what a thing weighs; the rest of what each is, is the setting's (src/canon/local-catalog.ts).
export interface KindMade { name: string; mass?: number }
export interface SpeciesMade { name: string }
export interface PeopleMade { name: string }
export interface CallingMade { name: string }
export interface KindsMade {
  items?: Record<string, KindMade>; species?: Record<string, SpeciesMade>; peoples?: Record<string, PeopleMade>;
  callings?: Record<string, CallingMade>;
}
// What a reading asked of the vocabulary that a module may give: references to kind definitions, each the kind's
// identity and its content's (its signature then): what the reading is good for, wherever each stands for the same
// again. Taken from the reading itself, as it asks (Vocabularies.kind, item, species), never guessed from its text; a
// symbol table's references would extend the same record (the symbol-table design's slice D).
export type KindReads = readonly (readonly [kind: string, content: string])[];
// A reading kept, with what it read.
export interface ReadAmong<T> { value: T; reads: KindReads }
interface Reading { reads: Map<string, string>; own: Set<string> }
export interface BoundVerbs { resolve: VerbResolver; key: string }
// A macro used in World Kyr (Use; see MacroUses), as written: the macro, each argument as written and what it was
// read as (words, a condition, or a name or figure), and the id its declarations are named by.
export interface MacroArgument { name?: string; kind: 'words' | 'predicate' | 'value'; text: string }
export interface MacroUse { id: string; macro: string; args: MacroArgument[] }
// What a use expands into: World's declarations, as the parser reads them, what filled each hole, and where the macro
// is defined.
export interface MacroExpansion {
  fields: { field: string; value: unknown }[]; bindings: Record<string, string>;
  // The holes filled by a name (the place, the calling), the expansion's participants.
  named: string[];
  definition: { file: string; line: number };
}
// The macros the setting gives the reading (MercyMacros), by a key that changes with any of them (what a parse is
// kept by), each use expanded and checked against its macro's holes.
export interface MacroLibrary { readonly key: string; expand(use: MacroUse): MacroExpansion }
interface VocabularyVerbs {
  edition?: BoundVerbs;
  bind?: (sources: SymbolSource[], context: VocabularyContext) => BoundVerbs;
  macros?: MacroLibrary;
}

// Vocabulary and read tracking belong to one compilation, never to the process. A campaign keeps this context for
// its parse, cache validation, and module installation; syntax-only callers use the explicit empty context.
export class VocabularyContext {
  static readonly none = new VocabularyContext(new EmptyVocabulary());
  // What the verbs are asked after as, in what a reading asked: no name of a kind.
  private static readonly verbsAsked = '\u0000verbs';
  private readonly edition?: BoundVerbs;
  private readonly bindVerbs?: VocabularyVerbs['bind'];
  readonly macros?: MacroLibrary;
  constructor(private readonly vocabulary: Vocabulary, private readonly open: Reading[] = [],
    verbs: VocabularyVerbs = {}) {
    if (verbs.edition) { this.edition = verbs.edition; }
    this.bindVerbs = verbs.bind;
    if (verbs.macros) { this.macros = verbs.macros; }
  }
  // An edition's key, asked of it only as it is wanted: it may be made then, by reading the rules it is of (the
  // setting's own standard verbs: OR-13225).
  private static keyed(edition: BoundVerbs): string {
    if (!edition.key) { throw new Error('A verb vocabulary needs its own nonempty edition'); }
    return edition.key;
  }
  // The verbs a hazard's effect is read with, noted among what the reading asked, by their edition: a text that asks
  // none is one parse for every set of rules it is read beside (the kernel's own, read for a story of fewer rules, had
  // been parsed again for each: OR-7850).
  get verbs(): VerbResolver | undefined {
    this.asked(VocabularyContext.verbsAsked); return this.edition?.resolve;
  }
  get verbKey(): string { return this.edition ? VocabularyContext.keyed(this.edition) : ''; }
  get id(): string { return this.vocabulary.id; }
  fork(): VocabularyContext {
    const verbs: VocabularyVerbs = {};
    if (this.edition) { verbs.edition = this.edition; }
    if (this.bindVerbs) { verbs.bind = this.bindVerbs; }
    if (this.macros) { verbs.macros = this.macros; }
    return new VocabularyContext(this.vocabulary.fork(), this.open, verbs);
  }
  withVerbs(verbs: VerbResolver, key: string): VocabularyContext {
    const edition = { resolve: verbs, key }; VocabularyContext.keyed(edition);
    return new VocabularyContext(this.vocabulary.fork(), this.open, { edition,
      ...this.macros ? { macros: this.macros } : {} });
  }
  // This reading with a library of macros its modules may use (MercyMacros), its kinds and verbs as they were.
  withMacros(macros: MacroLibrary): VocabularyContext {
    const verbs: VocabularyVerbs = { macros };
    if (this.edition) { verbs.edition = this.edition; }
    if (this.bindVerbs) { verbs.bind = this.bindVerbs; }
    return new VocabularyContext(this.vocabulary.fork(), this.open, verbs);
  }
  // What a parse is kept by for the macros it may expand: none, or the library's key.
  get macroKey(): string { return this.macros?.key ?? ''; }
  withRuleSources(sources: SymbolSource[]): VocabularyContext {
    if (!this.bindVerbs) { return this; }
    const { resolve, key } = this.bindVerbs(sources, this);
    return new VocabularyContext(this.vocabulary.fork(), this.open,
      { edition: { resolve, key }, bind: this.bindVerbs, ...this.macros ? { macros: this.macros } : {} });
  }
  fingerprint(): string { return this.vocabulary.fingerprint(); }
  // What kind of vocabulary it is (the canon's, none), apart from the kinds modules install: a reading kept by what it
  // read says only the local kinds it asked after (asked: the canon's leave no signature), so is kept on this too.
  get ground(): object { return Object.getPrototypeOf(this.vocabulary) as object; }
  local(name: string): boolean {
    const signature = this.vocabulary.signature(name);
    return signature !== undefined && signature !== '';
  }
  kind(id: string): { name: string; use?: unknown } | undefined {
    this.asked(id); return this.vocabulary.kind(id);
  }
  item(module: string, spec: LocalKindSpec, capabilities: ReadonlySet<string>): KindMade {
    if (spec.base.like) { this.asked(spec.base.like); }
    return this.vocabulary.item(module, spec, capabilities);
  }
  species(module: string, spec: LocalSpeciesSpec): SpeciesMade {
    this.asked(spec.like); return this.vocabulary.species(module, spec);
  }
  people(module: string, spec: LocalPeopleSpec): PeopleMade { return this.vocabulary.people(module, spec); }
  calling(module: string, spec: LocalCallingSpec): CallingMade { return this.vocabulary.calling(module, spec); }
  // A module's own kinds become local to this compilation and no other reader.
  install(catalog: KindsMade | undefined): void {
    for (const id of [...Object.keys(catalog?.items ?? {}), ...Object.keys(catalog?.species ?? {}),
      ...Object.keys(catalog?.peoples ?? {}), ...Object.keys(catalog?.callings ?? {})]) {
      for (const r of this.open) { r.own.add(id); r.reads.delete(id); }
    }
    this.vocabulary.install(catalog);
  }
  reading<T>(run: () => T): ReadAmong<T> {
    const r: Reading = { reads: new Map(), own: new Set() };
    this.open.push(r);
    try { return { value: run(), reads: [...r.reads] }; }
    finally { this.open.splice(this.open.lastIndexOf(r), 1); }
  }
  private signature(name: string): string | undefined {
    return name === VocabularyContext.verbsAsked ? this.verbKey : this.vocabulary.signature(name);
  }
  private asked(name: string, signature = this.open.length ? this.signature(name) : undefined) {
    if (signature === undefined) { return; }
    for (const r of this.open) { if (!r.own.has(name) && !r.reads.has(name)) { r.reads.set(name, signature); } }
  }
  apart(reads: KindReads, own: KindsMade | undefined): KindReads {
    return own ? reads.filter(([kind]) => !own.items?.[kind] && !own.species?.[kind] && !own.peoples?.[kind]
      && !own.callings?.[kind]) : reads;
  }
  holds(reads: KindReads): boolean {
    return reads.every(([name, signature]) => (this.signature(name) ?? '') === signature);
  }
  kept<T>(variants: readonly ReadAmong<T>[] | undefined): ReadAmong<T> | undefined {
    const kept = variants?.find(v => this.holds(v.reads));
    for (const [name, signature] of kept?.reads ?? []) { this.asked(name, signature); }
    return kept;
  }
  keep<T>(variants: readonly ReadAmong<T>[] | undefined, kept: ReadAmong<T>): ReadAmong<T>[] {
    const reads = JSON.stringify(kept.reads);
    return [kept, ...(variants ?? []).filter(v => JSON.stringify(v.reads) !== reads).slice(0, 3)];
  }
  ability(id: string): { name: string; unsupported?: Record<string, string> } | undefined {
    return this.vocabulary.ability(id);
  }
}
