import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { WorldDrawings } from '../../src/world/world-drawings';

// The place a story is bound to in a seed's first country, read from its drawing: a generated site's id is its own
// key's (OR-10361), never the order the country's sites were made in, so a spec names a place by what put it there.
export class BoundSite {
  static async of(seed: string, scenario: string, role: string, instance = 1): Promise<string> {
    const { placements } = await WorldDrawings.of(seed, NodeBundleSource.shared);
    const placed = placements.filter(p => p.scenario === scenario)[instance - 1];
    if (!placed?.bindings[role]) { throw new Error(`${seed} binds no ${scenario} ${role}`); }
    return `region__${placed.bindings[role]}`;
  }
}
