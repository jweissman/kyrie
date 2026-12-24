import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { WorldDrawings } from '../../src/world/world-drawings';
import { RegionWriter } from '../../src/world/region-writer';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { RegionChart } from '../../src/world/region-chart';
import { RegionGeography } from '../../src/world/region-geography';
import { LandModel } from '../../src/presentation/land-model';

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
  // Every place its chart puts on the map besides (a march-stone, a site standing in wild country, a landmark of the
  // wild), as the starts census reads them (OR-9583): taratejo's march-stones north and south were both of
  // Lilygrove, tavamowe's south and west both of Barkweald (two countries beside one drawn alike), and suvivuza had
  // two Iron Caves (a second cave whose every other name said "cave" again in Common).
  it('are each called by a name of their own where the map shows them, on three worlds the census found twins in', async () => {
    const all = (text: string) => [...text.matchAll(/^\s*Place (\S+) "([^"]+)" is (\S+) /gm)]
      .map(m => ({ id: m[1]!, name: m[2]!.toLowerCase(), kind: m[3]! }));
    for (const seed of ['taratejo', 'tavamowe', 'suvivuza']) {
      const { region } = await WorldDrawings.of(seed, NodeBundleSource.shared);
      const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
      const chart = RegionChart.of(region, RegionGeography.roads(region)) as { places: Record<string, number> };
      // Not the open country's stretches (one wood over many cells, named for the wood); and a site and the ground at
      // its door that bears its name are one place on the map (QuantityTwins, OR-9212).
      const every = all(text), ground = new Map(every.map(p => [p.id, p.name]));
      const named = every.filter(p => p.id in chart.places || ['wilderness', 'settlement', 'site'].includes(p.kind))
        .filter(p => !LandModel.tract.test(`region__${p.id}`) && !(p.kind === 'site' && p.id.endsWith('_site') && ground.get(p.id.slice(0, -5)) === p.name));
      const twins = named.filter(p => named.some(o => o.id !== p.id && o.name === p.name)).map(p => `${p.id} ${p.name}`);
      expect([seed, named.length > 20]).toEqual([seed, true]);
      expect([seed, twins]).toEqual([seed, []]);
    }
  });
  // The adventures' own countries besides: each one's first page is in every world from its start (OR-9541), so two
  // that called a road alike had every start name a place twice (main's nightly of 28 December, none of a hundred).
  it('are each called by a name of their own across the adventures, whose countries every world holds', () => {
    const files = [...new Glob('data/adventures/*/*.kyr').scanSync('.')].filter(f => !f.endsWith('placed.kyr'));
    const named = files.flatMap(f => places(readFileSync(f, 'utf8')).map(p => ({ at: `${f.split('/')[2]!}:${p.id}`, name: p.name })));
    const twins = named.filter(p => named.some(o => o.at !== p.at && o.name === p.name)).map(p => `${p.name} ${p.at}`);
    expect(named.length).toBeGreaterThan(200);
    expect(twins.sort()).toEqual([]);
  });
});
