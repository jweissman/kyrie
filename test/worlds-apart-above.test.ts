import { describe, expect, it } from 'bun:test';
import { ModuleSource } from 'kyr-lang';
import { ReferenceSettlement } from '../src/world/reference-settlement';
import { RegionEcology } from '../src/world/region-ecology';
import { RegionGrowth } from '../src/world/region-growth';
import { RegionNews } from '../src/world/region-news';
import { RegionTraffic } from '../src/world/region-traffic';
import type { Region, Site } from '../src/world/region-writer';
import { WorldAssembler } from '../src/world/world-assembler';

// A site, a town and a road have the same ids in every country (h1, s1, the first road), so what is drawn by the id
// alone is the same in every world (OR-11177, as OR-11175 below ground; DR-013: a draw's key has the world in it): a
// wolf's den at the first site had been the same wolves in 40 worlds of 40, the second town's gardens grew the same
// two plants in 27, and its keeper told one of four pieces of gossip in 21. The same draw in thirty worlds, side by
// side: no answer is given by more than half of them.
const worlds = 30, regions = Array.from({ length: worlds }, (_, n) => WorldAssembler.region(`apart${n}`, [0, 0]));
const most = (draw: (r: Region) => string): number => {
  const had = new Map<string, number>();
  for (const r of regions) { had.set(draw(r), (had.get(draw(r)) ?? 0) + 1); }
  return Math.max(...had.values());
};
describe('two worlds above ground', () => {
  it('have other beasts in the den of one site', () => {
    const wolf = { species: 'wolf', count: 2, label: 'the wolves', role: 'a wolf', nature: 'wild' };
    for (const id of ['h1', 'h2', 'h3', 'h4']) {
      const role = (region: Region) => RegionEcology.variant({ id } as Site, wolf, { habitat: 'barrow', region }).role;
      expect([id, most(role) <= worlds / 2]).toEqual([id, true]);
    }
  });
  // The first of the three is the village a life begins in, whose green is kept spare and grows nothing to gather
  // (DR-510, 28 December); the towns after it are held apart as it was.
  it('grow other things about the green of one town', () => {
    const grown = regions.map(r => ModuleSource.text(RegionGrowth.lines(r)).join('\n'));
    const villages = grown.filter((_, i) => ReferenceSettlement.of(regions[i]!));
    expect([villages.length > 0, villages.filter(g => /\bs1_green_/.test(g))]).toEqual([true, []]);
    for (const town of ['s2', 's3', 's4']) {
      const about = (r: Region) => [...new Set([...grown[regions.indexOf(r)]!
        .matchAll(new RegExp(`${town}_green_([a-z_]+?)(?=_\\d|_hid|\\W)`, 'g'))].map(m => m[1]))].join();
      expect([town, most(about) <= worlds / 2]).toEqual([town, true]);
    }
  });
  it('have other people on one road, and other news in one town', () => {
    for (const n of [0, 1, 2]) {
      expect([n, most(r => RegionTraffic.names(r)[n] ?? '') <= worlds / 5]).toEqual([n, true]);
      expect([n, most(r => RegionNews.of(r, r.settlements[n]!, 'keeper').gossip ?? '') <= worlds / 2]).toEqual([n, true]);
    }
  });
  it('are the same world made again', () => {
    const again = WorldAssembler.region('apart3', [0, 0]);
    expect(ModuleSource.text(RegionGrowth.lines(again))).toEqual(ModuleSource.text(RegionGrowth.lines(regions[3]!)));
    expect(RegionTraffic.names(again)).toEqual(RegionTraffic.names(regions[3]!));
  });
});
