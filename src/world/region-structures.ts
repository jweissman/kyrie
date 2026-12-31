import { Caches } from 'kyr-lang';
import type { BundleSource } from '../campaign/bundle-source';
import { GenerationSetting } from '../canon/generation-setting';
import { Content } from '../content';
import { RandomStreams } from '../rules/random-streams';
import type { Region } from './region-writer';
import { Countries } from './countries';
import { StoryPeople } from './story-people';
import type { Entry } from './world-assembler';
import { WorldGrid } from './world-grid';
import { WorldShape } from './world-shape';

// Where a country lies: the world's seed, its place on the grid, and the terrain of the world's first country, which
// may be given (Countries.plan).
interface Lies { seed: string; x: number; y: number; first: string }

// The building a country has of its own land's (OR-13978, DR-665): a row of the table of buildings by land
// (landStructure, data/generation/tables/places.json), placed as a standing story is, on a site of its own. A country
// with a shore has one of the shore's.
//
// A building is given to one country of a world at most. The countries are gone through outward from the first, and
// each has a row of its land's that none before it has, or none where they are all given. So it is the seed and the
// map that say who has it, and never which march a company crossed first (OR-1745).
export class RegionStructures {
  private static readonly given = Caches.make<string, Map<string, string>>({ name: 'the countries\' own buildings',
    layer: 'setting', scope: 'process', weigh: RegionStructures.weighed, most: 32 });
  // Its weight: the key's words, and a country and its row, some sixty letters, for each building given.
  private static weighed(this: void, key: string, given: Map<string, string>): number {
    return Caches.text(key) + 60 * given.size;
  }
  static land(region: Pick<Region, 'shore' | 'terrain'>): string { return region.shore ? 'shore' : region.terrain; }
  static async of(region: Region, base: BundleSource, at: Lies): Promise<Entry[]> {
    const row = this.row(this.land(region), at);
    return row ? [await this.entry(base, row)] : [];
  }
  private static row(land: string, { seed, x, y, first }: Lies): string | undefined {
    const rows = this.groups(), key = JSON.stringify([seed, first, rows]), id = WorldGrid.id(x, y);
    const given = this.given.get(key) ?? new Map<string, string>(), plan = Countries.plan(seed, first);
    this.given.set(key, given);
    for (let r = 0; r <= Math.abs(x) + Math.abs(y); r++) {
      for (const cell of Countries.ring(r)) {
        const at = WorldGrid.id(...cell), has = new Set(given.values());
        // No farther than itself, nor than the last of its land's.
        if (given.has(id) || !rows[land]?.some(row => !has.has(row))) { return given.get(id); }
        if (given.has(at) || plan.has(at) || WorldShape.sea(...cell)) { continue; }
        const drawn = WorldGrid.drawn(seed, ...cell);
        const its = at === id ? land : this.land(r ? drawn : { ...drawn, terrain: first });
        const row = this.next(rows[its] ?? [], its, { seed, given: has });
        if (row) { given.set(at, row); }
      }
    }
    return given.get(id);
  }
  // One of a land's rows that no country has yet, by the world's seed.
  private static next(rows: string[], land: string, { seed, given }: { seed: string; given: ReadonlySet<string> }):
    string | undefined {
    if (rows.every(row => given.has(row))) { return undefined; }
    for (let salt = 0; ; salt++) {
      const drawn = new Content(RandomStreams.key(seed, 'structure', land, salt)).generate('structure', { land });
      const { scenario } = drawn as { scenario: string };
      if (!given.has(scenario)) { return scenario; }
    }
  }
  // Every one of them, whatever land it is of.
  static all(base: BundleSource): Promise<Entry[]> {
    return Promise.all([...new Set(Object.values(this.groups()).flat())].map(id => this.entry(base, id)));
  }
  private static groups(): Record<string, string[]> {
    return (GenerationSetting.tables as unknown as { landStructure: { groups: Record<string, string[]> } })
      .landStructure.groups;
  }
  private static entry(base: BundleSource, id: string): Promise<Entry> {
    return StoryPeople.entry(base, base.resolve(`data/scenarios/${id}.scenario.json`));
  }
}
