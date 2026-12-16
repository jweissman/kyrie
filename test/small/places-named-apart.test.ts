import { describe, expect, it } from 'bun:test';
import { WorldDrawings } from '../../src/world/world-drawings';
import { RegionWriter } from '../../src/world/region-writer';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';

// No two places of a country are called alike at the world level (OR-9213; the owner, 21 December: "we shouldn't
// produce worlds with dupicate POI names at the world level"). The twins the census of the starts found
// (scripts/quantity/twins.ts) were the country's own, named at their source: a road through a wood had a land called
// as the wood (nuvabefu's two Darkwoods), two roads over one river each a land called the vale of that river, two sites
// in their own wild country each a stretch called by the same way from the same town ("the woods south of
// Riverview"). The countries drawn and written only, no world built: each of its settlements, stretches of wild
// country and sites named once. A world built whole is the starts census's (QuantityStarts, the world gate's
// "apart").
const places = (text: string) => [...text.matchAll(/^\s*Place (\S+) "([^"]+)" is (wilderness|settlement|site) /gm)]
  .map(m => ({ id: m[1]!, name: m[2]!.toLowerCase() }));
describe('a country\'s places', () => {
  it('are each called by a name of their own, on three countries that had twins', async () => {
    for (const seed of ['nuvabefu', 'subotegi', 'tafofuwe']) {
      const { region } = await WorldDrawings.of(seed, NodeBundleSource.shared);
      const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
      const named = places(text), twins = named.filter(p => named.some(o => o.id !== p.id && o.name === p.name));
      expect([seed, named.length > 20]).toEqual([seed, true]);
      expect([seed, twins]).toEqual([seed, []]);
    }
  });
});
