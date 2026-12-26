import type { BundleSource } from '../campaign/bundle-source';
import type { CountryCache } from '../campaign/country-cache';
import { Composition, type Composed, type DrawnCountry } from './compose/composition';
import type { ManifestEntry } from '../ports/realiser';
import { Costs } from '../costs';
import { Ledger, type Commitment } from './compose/ledger';
import type { WaysKept } from './compose/region-ways';
import { Trace } from './compose/trace';
import { RegionRumours } from './region-rumours';
import type { Region } from './region-writer';
import { TextHash, type VocabularyContext } from 'kyr-lang';

// What the kits' placements have made their own of the sites an inn's count tells of, and what the count says of
// each (FH-24: an inn had named the hobs' hold as an old place, and no more, its count written with the country before
// the kits were placed). The kits are placed here as the campaign places them when it loads, with the same seed, but
// against the country as its writers declare it (country), none of it filed: its rooms, its ways and what is fixed of
// it are what a reading of its files would give (test/inn-count-held), so on the same ledger the same places. The
// count is said as the country is filed after (WorldAssembler), and the campaign loads with this composition
// (Composition.keep).
// Kept by the countries a player's starts keep (kept: CountryCache), never by the process, where the country is kept
// by a key (CountryWritten.key): the kits read nothing else of a world but its manifest's entries and their own files,
// so the same entries against the same country are placed the same, and a second life into the country had placed them
// all again (a sixth of a second: every distance between its places).
interface At { seed: string; source: BundleSource; vocabulary: VocabularyContext; country: DrawnCountry;
  kept?: CountryCache | undefined; key?: string | undefined }
export class RegionHeld {
  static of(...a: Parameters<typeof RegionHeld.held>) { return Costs.timed('placed', () => this.held(...a)); }
  private static async held(region: Region, listed: ManifestEntry[],
    at: At & { path: string }): Promise<{ told: Record<string, string>; composed?: Composed }> {
    if (!listed.some(e => Composition.isKit(e))) { return { told: {} }; }
    // Read as the campaign's manifest is read (ModuleBundle.campaign): each path from the manifest's own.
    const { path, source } = at, entries = listed.map(m => Composition.isKit(m) ? m
      : { ...m, bundle: source.resolve(m.bundle, path) });
    const counted = RegionRumours.counted(region), told: Record<string, string> = {};
    const composed = await this.composed(entries, at);
    for (const p of composed.placements) {
      const site = p.told?.place.replace(/^.*__/, '');
      if (site && counted.has(site)) { told[site] = p.told!.says; }
    }
    return { told, composed };
  }
  private static async composed(entries: ManifestEntry[], at: At): Promise<Composed> {
    const { seed, source, vocabulary, kept } = at;
    if (!kept || !at.key) { return this.expand(entries, at); }
    const made = this.made.get(kept) ?? this.made.set(kept, new Map()).get(kept)!;
    const key = TextHash.of(JSON.stringify([at.key, seed, vocabulary.id, entries]));
    const had = made.get(key) ?? await this.read(kept, key, { source, vocabulary })
      ?? this.write(kept, key, await this.expand(entries, at));
    made.set(key, had);
    for (const oldest of made.keys()) { if (made.size <= 4) { break; } made.delete(oldest); }
    // Each life its own modules and placements (what a campaign's assembly is given); the ledger read, never written.
    return { ...had, modules: structuredClone(had.modules), placements: structuredClone(had.placements),
      refused: structuredClone(had.refused) };
  }
  private static readonly made = new WeakMap<CountryCache, Map<string, Composed>>();
  // The kits placed (counted as a campaign's are: Costs' kits).
  private static expand(entries: ManifestEntry[], { seed, source, vocabulary, country }: At): Promise<Composed> {
    return Costs.timed('kits', () => Composition.expand(entries, { seed, source, vocabulary, country }));
  }
  // Kept on disk beside the country where the keeping has a store (OR-7850: a quarter of a second of a life set out
  // into a country kept, every kit placed again): its modules, placements and refusals, the trace, and the ledger's
  // commitments in their order, from which the ledger is made again (Ledger.restore). Only a cache: one that will not
  // read is placed again, and so is one kept before its regions' ways were (OR-11294).
  private static file(kept: CountryCache, key: string): string { return `${kept.store!.content}-placed-${key}`; }
  private static async read(kept: CountryCache, key: string, at: { source: BundleSource;
    vocabulary: VocabularyContext }): Promise<Composed | undefined> {
    const text = kept.store?.readNow?.(this.file(kept, key));
    if (!text) { return undefined; }
    try {
      const k = JSON.parse(text) as Omit<Composed, 'ledger' | 'trace'> & { key: string; trace: Trace['entries'];
        commitments: Commitment[]; ways?: WaysKept[] };
      if (k.key !== key || !k.ways) { return undefined; }
      const trace = new Trace();
      trace.entries.push(...k.trace);
      return { modules: k.modules, placements: k.placements, refused: k.refused, trace,
        ...Composition.waiting(k.placements),
        ledger: Ledger.restore(await Composition.vocabulary(at.vocabulary, at.source), k.commitments, k.ways) };
    } catch { return undefined; }
  }
  private static write(kept: CountryCache, key: string, composed: Composed): Composed {
    const store = kept.store;
    if (store?.write) {
      const { modules, placements, refused, trace, ledger } = composed;
      kept.writes(store.write(this.file(kept, key), JSON.stringify({ key, modules, placements, refused,
        trace: trace.entries, commitments: ledger.commitments, ways: ledger.ways })));
    }
    return composed;
  }
}
