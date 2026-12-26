import { ModuleSource, TextHash, type VocabularyContext } from 'kyr-lang';
import type { CountryCache } from '../campaign/country-cache';
import type { BundleRequest } from '../campaign/module-bundle';
import { Costs } from '../costs';
import type { RegionSource } from './compose/geography';
import { CountryPlaces, type CountryPlan } from './country-places';
import { CountryWritings } from './country-writings';
import { QuarterImports } from './quarter-imports';
import { RegionWriter, type Company, type Region, type RegionLines, type RegionManifests } from './region-writer';
import type { Placement } from './world-assembler';
import type { Turns } from './turns';

export type Kept = CountryCache | undefined;
interface Written { root: string; placements: Placement[]; company: Company | null; vocabulary: VocabularyContext;
  modules: readonly BundleRequest[]; kept?: Kept; beyond?: boolean }

// A country written into a world's files, in two steps and once: its lines made, which say as values what rooms and
// ways it has (places: what its kits are placed against, OR-11296), and then its module filed (file), with what its
// inns count of the places the kits have made their own (Region.told). Between the two, each scenario's place in one
// of its towns is bound to open off the heart of its quarter, as the country says where that is (QuarterImports,
// OR-8150).
// kept: the countries a player's starts keep, by which its places and its files are kept, for a country as it stands
// and a company come into it alike (its size, contacts, coin and start, never who they are): the company's part had
// been written again for every life, the same text each time.
export class CountryWritten {
  private static readonly plans = new CountryWritings<CountryPlan>('places', plan => plan);
  private static readonly files = new CountryWritings<Record<string, string>>('files', files => ({ ...files }));
  private readonly taken: Record<string, string>;
  private readonly manifests: RegionManifests;
  private lines?: RegionLines;
  constructor(private readonly region: Region, private readonly at: Written) {
    this.taken = CountryWritten.taken(at.placements);
    this.manifests = RegionWriter.manifests(region, { company: at.company, taken: this.taken, beyond: at.beyond });
  }
  // What it is kept by as it stands now, where it is kept: all its lines and its files read.
  get key(): string | undefined {
    const { company, vocabulary, kept } = this.at;
    return kept && company ? TextHash.of(JSON.stringify([this.region, company, this.taken, vocabulary.id,
      ModuleSource.mode])) : undefined;
  }
  private made(): RegionLines {
    return this.lines ??= RegionWriter.lines(this.region, { company: this.at.company, taken: this.taken,
      vocabulary: this.at.vocabulary, kept: this.at.kept });
  }
  // The country as its kits are placed against it, as values: none of it filed, nor read back.
  places(): RegionSource & { comes: string[] } {
    const { country, comers } = this.manifests;
    const { hearts, ...plan } = Costs.time('written', () => this.kept(CountryWritten.plans, () => this.plan()));
    this.bind(hearts);
    return { install: RegionWriter.id, ...plan, exports: { ...country.exports, ...comers?.exports },
      commitments: [...country.assembly.commitments, ...comers?.assembly.commitments ?? []],
      comes: Object.keys(comers?.exports ?? {}) };
  }
  private plan(): CountryPlan {
    const { ahead, rest, deep, company } = this.made();
    return CountryPlaces.of([[...ahead, ...rest], deep, company], this.at.vocabulary);
  }
  private bind(hearts: Record<string, string>): void {
    const { country } = this.manifests;
    country.exports = { ...country.exports, ...QuarterImports.bind(this.at.modules, hearts) };
  }
  private kept<T>(by: CountryWritings<T>, make: () => T): T {
    const { key } = this;
    return key ? by.take(this.at.kept!, key, this.region, make) : make();
  }
  // Its module's files, put into the world's.
  file(files: Record<string, string>): void {
    this.put(files, Costs.time('written', () => this.kept(CountryWritten.files,
      () => RegionWriter.filed(this.region, this.made()))));
  }
  private put(files: Record<string, string>, parts: Record<string, string>): void {
    RegionWriter.put(files, `${this.at.root}/region`, parts, this.manifests);
  }
  // A country beyond the first, no kit placed in it and no company its own, written whole; the loop given its turns
  // where it is drawn ahead while the player reads (turns).
  static async beyond(region: Region, files: Record<string, string>, at: Omit<Written, 'company' | 'kept' | 'beyond'>,
    turns?: Turns): Promise<void> {
    const country = new CountryWritten(region, { ...at, company: null, beyond: true });
    const lines = country.lines = turns ? await RegionWriter.turned(region, country.taken, at.vocabulary, turns)
      : Costs.time('written', () => country.made());
    country.bind(CountryPlaces.hearts([...lines.ahead, ...lines.rest]));
    if (!turns) { country.file(files); return; }
    await turns.take();
    country.put(files, Object.fromEntries(await turns.through(RegionWriter.filing(region, lines))));
  }
  // The sites scenarios have taken, which no kit may also take.
  static taken(placements: Placement[]): Record<string, string> {
    return Object.fromEntries(placements.flatMap(p => p.generated.concat(Object.values(p.bindings))
      .filter(id => /^w\d+$/.test(id)).map(id => [id, p.scenario.replace(/[^A-Za-z0-9]/g, '_')])));
  }
}
