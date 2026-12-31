import { describe, expect, it } from 'bun:test';
import { NamesCensus } from '../../scripts/names-census';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { GenerationSetting } from '../../src/canon/generation-setting';
import { Structures } from '../../src/topology/structures';
import { Terrain } from '../../src/world/land/terrain';
import { RegionStructures } from '../../src/world/region-structures';
import type { Region } from '../../src/world/region-writer';
import { WorldAssembler } from '../../src/world/world-assembler';

// Which building a country has, by its land (OR-13978): a row of a table, whose story stands on a site of its own.
class Lands {
  static readonly table = (GenerationSetting.tables as unknown as
    { landStructure: { groups: Record<string, string[]> } }).landStructure.groups;
  static readonly kinds = new Set((GenerationSetting.tables as unknown as
    { siteKind: { groups: Record<string, { _key: string }[]> } }).siteKind.groups.structure!.map(k => k._key));
  static region(terrain: string, more: Partial<Region> = {}): Region {
    return { name: `The ${terrain}`, terrain, ancestry: 'human', domain: 'craft', deity: 'berem',
      wonder: { kind: 'spring', description: 'a spring' },
      settlements: [{ id: 's0', name: 'Bookhaven', size: 'town', trade: 'grain', inn: 'the Dry Page',
        innkeeper: 'Wat', priest: 'Ann', merchant: 'Meg', traveller: 'Hal', calling: 'warrior', cell: 0 }],
      sites: [], atlas: { land: Terrain.make(`lands-${terrain}`, terrain, { width: 9, height: 9 }),
        seats: [], ways: [], rivers: [], lakes: [], zones: [], borders: [] }, ...more };
  }
  // Whether a story lays its building by its country's key (OR-13879), a record of data/structures/laid: one that the
  // module names or, as the building comes into the world when its gate is come to, one of those that it stages.
  static async lays(base: NodeBundleSource, bundle: string,
    { source }: { source: string | string[] }): Promise<boolean> {
    const files = [source].flat().filter(s => s.endsWith('.kyr'));
    const own = await Promise.all(files.map(s => base.read(base.resolve(s, bundle))));
    const staged = own.flatMap(kyr => [...kyr.matchAll(/^ *Stage \w+ "[^"]+" of ([\w-]+) at/gm)].map(m => m[1]!));
    const sources = await Promise.all(staged.map(async id => (JSON.parse(await base.read(
      base.resolve(`data/situations/${id}/module.json`))) as { source: string | string[] }).source));
    return [source, ...sources].flat().some(s => /structures\/laid\/\w+\.json$/.test(s));
  }
  static async placed(region: Region): Promise<string[]> {
    const standing = await RegionStructures.of(region, NodeBundleSource.shared);
    const { placements } = WorldAssembler.settle(region, [], { seed: 'lands', rid: 'region', rounds: [0, 0],
      exclude: [], standing });
    return placements.map(p => p.scenario);
  }
}

describe('the table of buildings by land', () => {
  it('has a story for each of its rows, on a site of its own, and a building kept as a record or laid there', async () => {
    for (const [land, rows] of Object.entries(Lands.table)) {
      for (const row of rows) {
        const base = NodeBundleSource.shared, path = base.resolve(`data/scenarios/${row}.scenario.json`);
        const manifest = JSON.parse(await base.read(path)) as { modules: { bundle: string }[] };
        const bundle = base.resolve(manifest.modules[0]!.bundle, path);
        const module = JSON.parse(await base.read(bundle)) as { source: string | string[] };
        if (await Lands.lays(base, bundle, module)) { continue; }
        const files = [module.source].flat();
        const records = files.flatMap(s => /structures\/(\w+)\.json$/.exec(s)?.[1] ?? [])
          .filter(id => Structures.all().some(s => s.id === id));
        expect([land, row, records.length]).toEqual([land, row, 1]);
        // How it ends is heard of in the next town (test/small/word-goes, for the stories of a country's own people).
        const texts = await Promise.all(files.filter(s => s.endsWith('.kyr'))
          .map(s => base.read(base.resolve(s, bundle)))), kyr = texts.join('\n');
        // A site: in a building of the open country, which is none, the page had the country's map up over its rooms.
        expect([row, /Place house "[^"]+" is site within land\./.test(kyr)]).toEqual([row, true]);
        const facts = [...kyr.matchAll(/Assert noised\((\w+), outside, \w+\)/g)].map(m => m[1]!);
        expect([row, facts.length > 1, facts.filter(f => !kyr.includes(`Entity ${f}: fact`))]).toEqual([row, true, []]);
      }
      const region = Lands.region(land === 'shore' ? 'forest' : land, land === 'shore' ? { shore: 'west' } : {});
      const [placed] = await Lands.placed(region);
      expect(rows).toContain(placed!);
      expect(region.sites.map(s => Lands.kinds.has(s.kind))).toEqual([true]);
    }
  });
  it('gives a country of the shore the shore\'s and no other, and a land with no row none', async () => {
    expect(await Lands.placed(Lands.region('mountain', { shore: 'west' }))).toEqual(['tide-bell']);
    expect(await Lands.placed(Lands.region('nowhere'))).toEqual([]);
  });
  it('calls its site by words the languages library has in its Common (test/small/first-hex-common)', () => {
    const { siteNoun } = GenerationSetting.tables as unknown as { siteNoun: { groups: Record<string, string[]> } };
    const said = [...Lands.kinds].map(kind => [kind, (siteNoun.groups[kind] ?? []).filter(w => !NamesCensus.word(w))]);
    expect(said).toEqual([...Lands.kinds].map(kind => [kind, []]));
  });
});
