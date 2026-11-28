import { describe, expect, it } from 'bun:test';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepSites } from '../../src/world/deep/deep-sites';
import { ModuleSource } from '../../src/world/kyr-values';
import type { Region, Site } from '../../src/world/region-writer';

// A deep place laid under the reference game's woods is told where it is, four storeys down (OR-1940): at the stair
// under the fallen stones, on a ledge over a hall, the Delvers' mine had said "Spoil heaps run down the hillside in
// grey fans the heather has never taken", and its land's lines followed it (the scorched heather, the foxes' runs, the
// ravens at noon): only the barrow had words of its own for the stair's foot, and none had them for its land. Each
// purpose's own words, as DeepSites writes them for the woods: the stair's foot, its land told there, and the room the
// way in comes to, none of them its surface's.
const region = { name: 'wooded', key: 'wooded', sites: [] } as unknown as Region;
const site: Site = { id: 'w', kind: 'deep', name: 'the old place under the beeches', hours: 0 };
const values = { w: 'w', name: site.name, old: 'Lapisoratio', oldup: 'LAPISORATIO', land: 't', x: '1', y: '8',
  kingdom: 'Aergodrice', kingdomup: 'AERGODRICE', kingdomkind: 'none', fallen: 'none', fate: 'They went down.',
  town: 't', townname: 'Windworth', keeper: 't_innkeeper', priest: 't_priest', merchant: 't_merchant', holy: 't_shrine',
  where: 'under the old woods above Windworth', keeperat: 't_taproom' };
// What only open country shows: a hill's face, its growth and grazing, the sky over it. (The barrow's court may say
// the woods have grown over its mound: that is what it was, not what is seen.)
const surface = /hillside|heather|\bsheep\b|\bgrass|\bfield|\bslope|\bvalley|\bditch\b|ravens|foxes|the sun\b|sky/i;
const said = (lines: string[], place: string) => ModuleSource.text(lines)
  .filter(l => new RegExp(`^ {2}Observe \\w+ at ${place} `).test(l)).map(l => /"((?:[^"\\]|\\.)*)"/.exec(l)?.[1] ?? '');
describe('a deep place under the old woods, told where it is', () => {
  for (const art of DeepPurposes.order) {
    const purpose = DeepPurposes.of(art)!;
    it(`the ${art} purpose's stair foot, its land and its way in speak of the ledge, not the hill`, () => {
      expect(purpose.wooded).toBeTruthy();
      expect(purpose.plan.wooded).toBeTruthy();
      expect(purpose.land?.wooded).toBeTruthy();
      const lines = DeepSites.lines(region, site, { purpose, values, rivals: false, buried: 'Windworth', wooded: true });
      const head = said(lines, 'w');
      expect(head.some(t => t.includes('older than the woods above it') && t.includes('LAPISORATIO'))).toBe(true);
      // Its land as the ledge shows it, every sign of it: the open country's never.
      const land = purpose.land!.wooded!;
      for (const t of [land.blight, ...Object.values(land.signs), land.healed]) { expect(head).toContain(t); }
      for (const t of [purpose.land!.blight, ...Object.values(purpose.land!.signs)]) { expect(head).not.toContain(t); }
      expect(Object.keys(land.signs).sort()).toEqual(Object.keys(purpose.land!.signs).sort());
      const mouth = ModuleSource.text(lines).find(l => /^ {2}Place \w+ .* is room within /.test(l))!.split(' ')[3]!;
      expect(head.concat(said(lines, mouth)).filter(t => surface.test(t))).toEqual([]);
    });
  }
  it('the open country keeps its own words for the land', () => {
    const purpose = DeepPurposes.of('deep')!;
    const head = said(DeepSites.lines(region, site, { purpose, values, rivals: false }), 'w');
    expect(head).toContain(purpose.land!.blight);
    expect(head.some(t => /hillside/.test(t))).toBe(true);
  });
});
