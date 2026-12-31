import type { BundleSource } from '../../campaign/bundle-source';
import { ModuleBundle, type BundleManifest, type BundleRequest } from '../../campaign/module-bundle';
import { type Module, ModuleParser, ModuleSource, SceneModules, type VocabularyContext } from 'kyr-lang';
import { Composer, type Placement } from './composer';
import { Geography, type RegionSource } from './geography';
import { Kits } from './kit';
import { Ledger } from './ledger';
import { Trace } from './trace';
import { ModuleExports } from '../../campaign/module-exports';
import { ManifestEntries, type KitEntry, type ManifestEntry, type Realised, type RealiserDomain } from '../../ports/realiser';

// A campaign manifest entry that asks for a kit (KitEntry) is the runtime's to declare: its realiser port asks this
// composition to place it (OR-8593).
export type { KitEntry, ManifestEntry } from '../../ports/realiser';
export interface Composed extends Realised {
  ledger: Ledger; trace: Trace; placements: Placement[];
  // Optional kits that could not be placed, and why.
  refused: { id: string; reason: string }[];
}
// A drawn country as its writers declare it (CountryWritten.places), given as values: its places, ways, exports and
// what is fixed of it, those of its company's part among them; and, by name, what that part exports (comes).
export interface DrawnCountry extends RegionSource { comes: string[] }
// A module manifest may describe its module for assembly: the facts its author fixes about the places it exports.
export interface AssemblyNote { commitments?: string[][] }

// Turns a campaign's kit entries into ordinary module requests. Modules listed before a kit that describe
// themselves for assembly (regions) are read into the ledger; each kit is then placed against what is committed by
// then, in the order listed, with the campaign's seed. An authored campaign that cannot be composed does not load.
// A country still being written is given as values (country), and nothing of it is read.
export class Composition {
  static readonly vocabularyPath = 'data/assembly/vocabulary.kyr';
  private static vocabularies = new WeakMap<BundleSource, Promise<Module>>();
  static isKit(entry: ManifestEntry): entry is KitEntry { return ManifestEntries.isKit(entry); }
  // What the runtime asks of the setting as it realises a campaign that asks for kits (Realiser, OR-8593), given by
  // each root's boot: this composition itself, its take and expand.
  static get realiser(): RealiserDomain { return this; }
  // A campaign's composition as this composition made it, read back from the manifest that carries it.
  static of(manifest: { composition?: Realised }): Composed | undefined {
    return manifest.composition as Composed | undefined;
  }
  // A composition made already for a campaign's manifest, as a world's assembler makes it before its country is filed,
  // so that the inn's count can say what the kits made their own (RegionHeld), kept for the campaign that loads it from
  // the same source, path and seed: the same entries against the same country. Taken once: a second campaign from the
  // same world composes its own, reading the country's files (campaign isolation).
  private static readonly made = new WeakMap<BundleSource, Map<string, Composed>>();
  static keep(source: BundleSource, path: string, seed: string, composed: Composed): void {
    const kept = this.made.get(source) ?? new Map<string, Composed>();
    kept.set(`${path}\u0000${seed}`, composed);
    this.made.set(source, kept);
  }
  static take(source: BundleSource, path: string, seed: string): Composed | undefined {
    const kept = this.made.get(source), key = `${path}\u0000${seed}`, composed = kept?.get(key);
    kept?.delete(key);
    return composed;
  }
  static vocabulary(context: VocabularyContext, source: BundleSource): Promise<Module> {
    let cached = this.vocabularies.get(source);
    if (!cached) {
      cached = source.read(source.resolve(this.vocabularyPath)).then(text => ModuleParser.parseWithin(context, text));
      this.vocabularies.set(source, cached);
    }
    return cached;
  }
  static async expand(entries: ManifestEntry[], at: { seed: string; source: BundleSource;
    vocabulary: VocabularyContext; country?: DrawnCountry }): Promise<Composed> {
    const { seed, source, vocabulary, country } = at, ledger = new Ledger(await this.vocabulary(vocabulary, source));
    const modules: BundleRequest[] = [], placements: Placement[] = [], refused: Composed['refused'] = [];
    let composer: Composer | undefined;
    for (const entry of entries) {
      if (!this.isKit(entry)) {
        modules.push(entry);
        // A part of a module (ModuleExtension) is read with it, as one: the company's places among the country's.
        const parts = this.parts(entries, entry.id);
        if (country?.install === entry.id) { Geography.read(ledger, country); }
        else if (!entry.under) { await this.region(vocabulary, ledger, entry, { source, parts }); }
        continue;
      }
      composer ??= new Composer(ledger, { seed, source, context: this.context(ledger) });
      const kit = await Kits.load(source, entry.kit);
      const placement = composer.place(kit, { kit: kit.manifest.id, id: entry.id,
        ...(entry.fix ? { fix: entry.fix } : {}) });
      if (!placement) {
        const reason = composer.trace.refusals().at(-1) ?? 'refused';
        if (entry.optional) { refused.push({ id: entry.id, reason }); continue; }
        throw new Error(`Cannot place ${entry.id}: ${reason}`);
      }
      placements.push(placement);
      modules.push(...placement.modules);
    }
    return { modules: await this.country(modules, placements, at), ledger, trace: composer?.trace ?? new Trace(),
      placements, refused, ...this.waiting(placements) };
  }
  // The placements whose kits let them wait, as the runtime holds them back (Realised.lazy; PendingPlacements); and of
  // every other, those who tell of it, each apart (a placement's word held apart from its body, OR-7850).
  // One that waits only through the first frame waits so without those who tell of it, who wait each on its own.
  static waiting(placements: readonly Placement[]): Pick<Realised, 'lazy'> {
    const lazy = placements.flatMap(p => p.lazy === 'frame' ? [{ id: p.id, frame: true as const,
      modules: p.modules.map(m => m.id).filter(id => !p.tellers?.includes(id)), ...Composition.held(p) },
    ...this.tellers(p)]
      : p.lazy ? [{ id: p.id, modules: p.modules.map(m => m.id), ...Composition.held(p) }] : this.tellers(p));
    return lazy.length ? { lazy } : {};
  }
  // How long one waits, and what it has settled meanwhile.
  private static held(p: Placement): { due?: number | 'neared'; settles?: Placement['settles'] } {
    return { ...p.due !== undefined ? { due: p.due } : {}, ...p.settles ? { settles: p.settles } : {} };
  }
  private static tellers(p: Placement): NonNullable<Realised['lazy']> {
    return (p.tellers ?? []).map(id => ({ id, modules: [id], word: true as const }));
  }
  // The kits that name nothing of a part (the company's, installed into its country at Play: ModuleExtension), nor of
  // a kit that does, installed with the country, before its first part: a country made ahead holds them, and who comes
  // is installed after (OR-4544). Placed as before; only where they are installed moves.
  private static async country(modules: BundleRequest[], placements: Placement[], { source, country }:
    { source: BundleSource; country?: DrawnCountry }): Promise<BundleRequest[]> {
    if (!placements.length || !modules.some(m => m.under)) { return modules; }
    const named = new Set<string>();
    for (const part of modules.filter(m => m.under)) {
      const names = part.under === country?.install ? country!.comes
        : Object.keys((await this.manifest(source, part.bundle)).manifest.exports ?? {});
      for (const name of names) { named.add(`${part.under}.${name}`); }
    }
    const after = new Set<string>(), ahead = new Set<BundleRequest>();
    for (const p of placements) {
      const reads = p.modules.flatMap(m => Object.values(m.imports ?? {}));
      const later = reads.some(r => named.has(r) || after.has(r.slice(0, r.indexOf('.'))));
      for (const m of p.modules) { if (later) { after.add(m.id); } else { ahead.add(m); } }
    }
    const rest = modules.filter(m => !ahead.has(m)), at = rest.findIndex(m => m.under);
    return [...rest.slice(0, at), ...modules.filter(m => ahead.has(m)), ...rest.slice(at)];
  }
  // Places a kit into a campaign already composed: the campaign's own composition is made again (the same seed gives
  // the same ledger), and the new kit is placed against it, so it can take nothing already taken. The modules it
  // returns are installed into the running campaign as they are.
  static async introduce(path: string, entry: KitEntry,
    at: { seed: string; source: BundleSource; vocabulary: VocabularyContext }):
    Promise<{ placement?: Placement; trace: Trace; ledger: Ledger }> {
    const { seed, source } = at, raw = JSON.parse(await source.read(path)) as { modules: ManifestEntry[] };
    const entries = raw.modules.map(m => Composition.isKit(m) ? { ...m, kit: source.resolve(m.kit, path) }
      : { ...m, bundle: source.resolve(m.bundle, path) });
    const before = await this.expand(entries, at);
    const composer = new Composer(before.ledger, { seed, source, context: this.context(before.ledger) });
    const kit = await Kits.load(source, source.resolve(entry.kit, path));
    const placement = composer.place(kit, { kit: kit.manifest.id, id: entry.id,
      ...(entry.fix ? { fix: entry.fix } : {}) });
    return { ...(placement ? { placement } : {}), trace: composer.trace, ledger: before.ledger };
  }
  private static parts(entries: ManifestEntry[], id: string): string[] {
    return entries.flatMap(e => !this.isKit(e) && e.under === id ? [e.bundle] : []);
  }
  // A module that describes itself for assembly contributes its places and ways to the ledger; with its parts
  // (bundles: their manifests), whose places and ways are its own.
  static async region(context: VocabularyContext, ledger: Ledger, entry: BundleRequest,
    { source, parts = [] }: { source: BundleSource; parts?: string[] }): Promise<void> {
    const [own, ...more] = await Promise.all([entry.bundle, ...parts].map(p => this.manifest(source, p)));
    if (!own!.manifest.assembly) { return; }
    const all = [own!, ...more];
    const parsed = (await Promise.all(all.map(m => this.files(context, m.manifest, m.path, source)))).flat();
    const company = parsed.find(m => m.company)?.company;
    const module = { ...parsed[0]!, ...company ? { company } : {}, entities: parsed.flatMap(m => m.entities),
      initial: parsed.flatMap(m => m.initial) };
    const commitments = all.flatMap(m => m.manifest.assembly?.commitments ?? []);
    Geography.read(ledger, { install: entry.id, ...Geography.of(module),
      exports: Object.assign({}, ...all.map(m => ModuleExports.locals(m.manifest.exports))) as Record<string, string>,
      ...commitments.length ? { commitments } : {} });
  }
  private static async manifest(source: BundleSource, path: string) {
    return { path, manifest: JSON.parse(await source.read(path)) as BundleManifest & { assembly?: AssemblyNote } };
  }
  // A module in several files (a generated region) is read whole: its places and ways are in all of them. Each with
  // what was declared for it as values (ModuleSource), as the module is loaded: its ways across country are among
  // them (AX-04: read without them, the composer had placed the raiders' hold elsewhere). Read, never changed: the
  // parses as they are kept, uncopied, which its loading then finds (ModuleBundle.parsed).
  private static async files(context: VocabularyContext, manifest: BundleManifest, path: string,
    source: BundleSource): Promise<Module[]> {
    const names = Array.isArray(manifest.source) ? manifest.source : [manifest.source];
    const files = names.map(f => source.resolve(f, path));
    const texts = await SceneModules.texts(files, source), sources = await ModuleSource.sources(manifest, path, source);
    return texts.map((text, i) => ModuleBundle.parsed(context, { path: files[i]!, text }, sources[i]));
  }
  // The region's context for Deem: its terrain, as committed.
  static context(ledger: Ledger): Record<string, string> {
    const terrain = ledger.solve(ModuleParser.predicate('terrain(?r, ?t)'))[0]?.['?t'];
    return terrain ? { terrain } : {};
  }
}
