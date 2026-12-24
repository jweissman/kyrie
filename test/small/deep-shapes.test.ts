import { describe, expect, it } from 'bun:test';
import { DeclaredLines } from 'kyr-lang';
import { PlaceShapes } from '../../scripts/place-shapes';
import { GraphSolver } from '../../src/topology/graph-solver';
import type { PlaceGraph } from '../../src/topology/place-graph';
import { ShapeReading } from '../../src/topology/shape-reading';
import { Throughways } from '../../src/topology/throughways';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepForks } from '../../src/world/deep/deep-forks';
import { DeepLayouts, type DeepLayout, type DeepLevel } from '../../src/world/deep/deep-layout';
import { DeepPacing } from '../../src/world/deep/deep-pacing';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepSites } from '../../src/world/deep/deep-sites';
import { Provinces } from '../../src/world/provinces';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionUndertown } from '../../src/world/region-undertown';
import { WorldAssembler } from '../../src/world/world-assembler';

// The floors below the makers' works, each drawn as a shape by Deem and given positions after (OR-10951, the first
// landing of OR-10896; the owner, 28 December: "less wandering/circularity in general -- more structure"). Each had
// been a line with stubs: of the ten seeds' thirty, none could be gone round, nine gave a choice of way, and five told
// something of each way before it was taken. Generator functions and countries drawn; no world assembled.
const drawn = DeepPurposes.order.flatMap(art => Array.from({ length: 40 }, (_, n) => {
  const key = `shape${n}:w8:deep`, purpose = DeepBelow.extend(DeepPurposes.of(art)!, key);
  const layout = DeepLayouts.make(purpose, 'w8', key);
  return { purpose, layout, key, floors: layout.levels.filter(l => l.shape) };
}));
const within = (layout: DeepLayout, level: DeepLevel): PlaceGraph => {
  const ids = new Set(level.rooms.map(r => r.id));
  return { entry: level.shape!.from, places: level.rooms.map(r => ({ id: r.id, depth: 0 })),
    ways: layout.links.filter(l => ids.has(l.a) && ids.has(l.b)) };
};
describe('a floor below the makers\' works', () => {
  it('is gone into by one way and home by another, with no dead end, and is never shaped as the floor above', () => {
    const names = new Set<string>();
    for (const { layout, floors } of drawn) {
      expect(floors.length).toBe(3);
      floors.forEach((f, i) => {
        names.add(f.shape!.name);
        const graph = within(layout, f);
        expect([ShapeReading.of(graph).deadEnds, new Throughways(graph, f.shape!.to).round()]).toEqual([0, true]);
        expect(f.shape!.name).not.toBe(floors[i - 1]?.shape?.name ?? '');
      });
    }
    expect([...names].sort()).toEqual(['gauntlet', 'ring']);
  });
  it('has each room beside every room a two-way passage joins it to, and no two rooms in one place', () => {
    for (const { layout, floors } of drawn) {
      for (const f of floors) {
        const at = new Map(f.rooms.map(r => [r.id, r]));
        expect(new Set(f.rooms.map(r => `${r.x},${r.y}`)).size).toBe(f.rooms.length);
        for (const { a, b } of within(layout, f).ways.filter(w => !w.oneWay)) {
          expect(Math.abs(at.get(a)!.x - at.get(b)!.x) + Math.abs(at.get(a)!.y - at.get(b)!.y)).toBe(1);
        }
      }
    }
  });
  it('is held harder nearer its warden than where it is come into', () => {
    // Of the bands the deep's own files write (a party of the canon's reckons its danger its own way).
    let held = 0;
    for (const { purpose, layout, key, floors } of drawn) {
      const plan = DeepPacing.plan(purpose, layout, key), own = purpose.dwellers.flatMap(d => d.groups);
      for (const f of floors) {
        const [first, second] = [1, 2].map(n => plan.find(c => c.room.id === f.rooms[n]!.id)?.dwellers)
          .map(d => d && !d.elite && own.includes(d.group) ? d.level : undefined);
        if (first !== undefined && second !== undefined) { held++; expect(second - first).toBe(1); }
      }
    }
    expect(held).toBeGreaterThan(20);
  });
});
describe('the ways through a floor below the makers\' works, on ten seeds', () => {
  it('part before its way down, something told of each before one is taken, and its end shown where it begins', () => {
    const untold: string[] = [], roaming: string[] = [];
    for (const seed of PlaceShapes.seeds) {
      const region = WorldAssembler.region(seed, [0, 0]), town = ReferenceSettlement.of(region)!;
      region.provinces = Provinces.flood(region, Provinces.situate(region));
      const purpose = RegionUndertown.purpose(region)!, site = { id: `${town.id}_ud`, kind: '', name: '', hours: 0 };
      const { layout } = DeepSites.laid(region, site, { purpose, wooded: true });
      const lines = RegionUndertown.lines(region, town).map(l => DeclaredLines.text(l)).join('\n').split('\n');
      const told = lines.filter(l => /^\s*Observe /.test(l));
      // And a band graver than its floor keeps its post, met by the way that tells of it: none goes about.
      const posts = layout.levels.flatMap(l => l.rooms).filter(r => r.threat).map(r => `Rule ${r.id}_dwellers_wanders `);
      roaming.push(...posts.filter(p => lines.some(l => l.includes(p))));
      for (const floor of layout.levels.filter(l => l.shape)) {
        const forks = DeepForks.forks(layout, floor), { from, to } = floor.shape!;
        expect(forks.size).toBeGreaterThan(0);
        for (const [at, ways] of forks) {
          untold.push(...ways.filter(w => !told.some(l => l.includes(` at ${at} `) && l.includes(`{${w}}`)))
            .map(w => `${seed} ${at} ${w}`));
        }
        expect(told.filter(l => l.includes(`Observe ${to}_far at ${from} `) || l.includes(`Observe ${to}_over at ${from} `)))
          .toHaveLength(1);
      }
    }
    expect(untold).toEqual([]);
    expect(roaming).toEqual([]);
  }, 30000);
});
describe('a shape that cannot be drawn', () => {
  it('is refused, its ways named, and never laid askew', () => {
    const star = { entry: 'hub', places: ['hub', ...'abcdefgh'].map(id => ({ id, depth: 0 })),
      ways: [...'abcdefgh'].map(b => ({ id: `hub_${b}`, a: 'hub', b, kind: 'tunnel', minutes: 2 })) };
    expect(() => GraphSolver.lay(star)).toThrow('hub_a, hub_b');
    expect(() => GraphSolver.lay({ ...star, ways: star.ways.slice(1) })).toThrow('no way joins a');
  });
});
