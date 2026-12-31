import type { BundleSource } from '../campaign/bundle-source';
import { GenerationSetting } from '../canon/generation-setting';
import { Content } from '../content';
import { RandomStreams } from '../rules/random-streams';
import type { Region } from './region-writer';
import { RegionKey } from './region-key';
import { StoryPeople } from './story-people';
import type { Entry } from './world-assembler';

// The building a country has of its own land's (OR-13978, DR-665): drawn from the table of buildings by land
// (landStructure, data/generation/tables/places.json), by the country's own key, and placed as a standing story is, on
// a site of its own. A country with a shore draws among the shore's. What the world's first country
// has, none beyond it has again (Frontier.placed).
export class RegionStructures {
  static land(region: Region): string { return region.shore ? 'shore' : region.terrain; }
  static async of(region: Region, base: BundleSource): Promise<Entry[]> {
    const land = this.land(region);
    if (!this.groups()[land]) { return []; }
    const key = RandomStreams.key(RegionKey.of(region), 'structure');
    const { scenario } = new Content(key).generate('structure', { land }) as { scenario: string };
    return [await this.entry(base, scenario)];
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
