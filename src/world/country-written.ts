import type { VocabularyContext } from 'kyr-lang';
import type { BundleRequest } from '../campaign/module-bundle';
import { RegionWriter, type Company, type Region } from './region-writer';
import type { Placement } from './world-assembler';
import { QuarterImports } from './quarter-imports';
import type { Turns } from './turns';
import { Costs } from '../costs';

export type Kept = Parameters<typeof RegionWriter.write>[3]['kept'];
// A country written into a world's files (RegionWriter), and then each scenario's place in one of its towns bound to
// open off the heart of its quarter, now that the country says where that is (QuarterImports, OR-8150).
export class CountryWritten {
  // Writes the region, its module and its manifest. The framework's kits are composed against it as the campaign
  // loads: wild country gives a kit the places off the roads it wants, and one refused all the same is left out of the
  // world (they are optional there), the trace saying why.
  static write(region: Region, at: { files: Record<string, string>; root: string; placements: Placement[];
    company: Company | null; vocabulary: VocabularyContext; kept?: Kept; beyond?: boolean;
    modules?: readonly BundleRequest[] }): string | undefined {
    return Costs.time('written', () => this.writing(region, at));
  }
  private static writing(region: Region, at: Parameters<typeof CountryWritten.write>[1]): string | undefined {
    const key = RegionWriter.write(at.files, at.root, region, { company: at.company, taken: this.taken(at.placements),
      vocabulary: at.vocabulary, ...at.kept ? { kept: at.kept } : {}, ...at.beyond ? { beyond: true } : {} });
    QuarterImports.bind(at.modules ?? [], at.files, at.root);
    return key;
  }
  // A country beyond the first written so, the loop given its turns (Turns: drawn ahead while the player reads).
  static async turned(region: Region, at: { files: Record<string, string>; root: string; placements: Placement[];
    vocabulary: VocabularyContext; modules: readonly BundleRequest[]; turns: Turns }): Promise<void> {
    await RegionWriter.writeTurned(at.files, at.root, region, { taken: this.taken(at.placements),
      vocabulary: at.vocabulary, turns: at.turns });
    QuarterImports.bind(at.modules, at.files, at.root);
  }
  // The sites scenarios have taken, which no kit may also take.
  static taken(placements: Placement[]): Record<string, string> {
    return Object.fromEntries(placements.flatMap(p => p.generated.concat(Object.values(p.bindings))
      .filter(id => /^w\d+$/.test(id)).map(id => [id, p.scenario.replace(/[^A-Za-z0-9]/g, '_')])));
  }
}
