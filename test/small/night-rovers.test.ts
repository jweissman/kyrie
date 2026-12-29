import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../../src/world/world-assembler';
import { RegionRovers } from '../../src/world/region-rovers';
import { RegionGeography } from '../../src/world/region-geography';
import { RegionTracts } from '../../src/world/region-tracts';
import { ModuleSource } from 'kyr-lang';

// Danger at night, a little (OR-1235; the owner, 26 November, as AGENTS.md has it: "danger is genuine; roads carry a
// little"): every country with rovers has one band besides its footpads that goes about by night (a pack, or the
// hungry dead), over open country and road away from its towns; it comes only in the dark, once, and warns first, as
// a territorial band does. Generator lines only, over four countries' first regions.
describe('the night\'s band', () => {
  for (const seed of ['iscoed', 'a1', 'thorn', 's0']) {
    it(`goes about ${seed} by night alone, warns first, and keeps off its towns`, () => {
      // Read as Kyr: where a rover goes about is declared as values (ModuleSource, AX-04).
      const region = WorldAssembler.region(seed, [0, 0]), lines = ModuleSource.text(RegionRovers.lines(region));
      const nightly = lines.flatMap(l => [...l.matchAll(/Assert byNight\((\w+)\)/g)].map(m => m[1]!));
      expect(nightly).toHaveLength(1);
      const id = nightly[0]!;
      expect(id).toMatch(/^wr\d+n$/);
      const person = lines.join('\n').split(`Person ${id} `)[1]!.split('\n  }')[0]!;
      expect(person).toContain('Temperament territorial.');
      expect(person).toContain('Warns "');
      // By day nothing of it comes: the one rule every rover comes by asks daylight of the others, and the dark of it.
      expect(lines.join('\n')).toMatch(/Rule roams_by when [^{]*byNight\(\?r\) and dark\(\) or not byNight\(\?r\) and not dark\(\)/);
      const roams = lines.filter(l => l.includes(`roams(${id}, `));
      expect(roams.length).toBeGreaterThan(0);
      for (const town of region.settlements.flatMap(t => t.cell === undefined ? [] : [RegionTracts.id(t.cell)])) {
        expect(roams.some(l => l.includes(`, ${town})`))).toBe(false);
      }
    });
  }
});

// A little danger off the deep (OR-9580; the owner, 1 December: one or two combats a game day off the core loop;
// AGENTS.md: roads carry a little): the road's footpads go up and down the country's roads and its marches, where its
// roads go out, by day, and come again on another day while they stand; they warn first. Generator lines only.
describe('the road\'s band', () => {
  for (const seed of ['iscoed', 'thorn']) {
    it(`goes about ${seed}'s roads and marches by day, warns first, and comes again on another day`, () => {
      const region = WorldAssembler.region(seed, [0, 0]), lines = ModuleSource.text(RegionRovers.lines(region));
      const comes = lines.filter(l => /Rule wr\d+r_comes when /.test(l));
      expect(comes).toHaveLength(1);
      const id = /Rule (wr\d+r)_comes/.exec(comes[0]!)![1]!;
      expect(comes[0]).toContain(`rovedDay(${id}) < day(clock) and not dark()`);
      const person = lines.join('\n').split(`Person ${id} `)[1]!.split('\n  }')[0]!;
      expect(person).toContain('Temperament territorial.');
      expect(person).toContain('Warns "');
      expect(lines.some(l => l.includes(`haunts(${id}, edge_`))).toBe(true);
      expect(lines.some(l => l.includes(`roams(${id}, edge_`))).toBe(false);
    });
  }
  // They had gone over the country beside a road and never the road's own place, where whoever walks one is, and 25
  // hours of road met nobody (OR-12097).
  for (const seed of ['iscoed', 'a1', 'thorn', 's0']) {
    it(`stands on ${seed}'s own roads, each it goes over and no other, and never on a new life's first`, () => {
      const region = WorldAssembler.region(seed, [0, 0]), text = ModuleSource.text(RegionRovers.lines(region)).join('\n');
      const id = /Rule (wr\d+r)_comes/.exec(text)![1]!;
      const on = (relation: string) => [...text.matchAll(new RegExp(`${relation}\\(${id}, (\\w+)\\)`, 'g'))].map(m => m[1]!);
      const beside = new Set(on('roams')), over = RegionGeography.roads(region)
        .filter(r => r.route.cells.some(c => beside.has(RegionTracts.id(c)))).map(r => r.way);
      expect(over.length).toBeGreaterThan(0);
      expect(on('haunts').filter(p => !p.startsWith('edge_')).sort()).toEqual(over.sort());
      expect([...beside, ...on('haunts')].filter(p => p.endsWith('_approach'))).toEqual([]);
    });
  }
});
