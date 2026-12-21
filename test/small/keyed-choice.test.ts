import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Countries } from '../../src/world/countries';
import { Draw } from '../../src/world/land/draw';
import { RegionWriter } from '../../src/world/region-writer';
import { StrategicAtlas } from '../../src/world/strategic-atlas';
import { WorldAssembler, type Entry } from '../../src/world/world-assembler';

// Choice keyed by identity (OR-10361). The library's draw was one weighted pick a round, keyed by the round, and each
// generated site was numbered by count: adding one scenario reshuffled world 2 (its den gone, its wild sites
// renumbered), and the library reversed moved every country (24 of 24 seeds). Each scenario is now ranked by its own
// id and instance, and each generated site numbered by its own key, so an entry added moves a country only where it
// is placed itself, and the library's order moves none.
const base = NodeBundleSource.shared;
const library = await WorldAssembler.library(base, 'data/scenarios/library.json');
const standing = await WorldAssembler.library(base, WorldAssembler.standing);
const seeds = ['s0', 's1', 's2', 's3', 's4', 's5'];

class Country {
  static placed(seed: string, lib: Entry[]): string[] {
    const region = WorldAssembler.region(seed, [0, 0]);
    region.further = Countries.further(region, seed);
    const kept = standing.filter(e => (StrategicAtlas.standing(region) ?? [e.manifest.id]).includes(e.manifest.id));
    return WorldAssembler.settle(region, lib, { seed, rid: RegionWriter.id, heralds: [], standing: kept,
      ...StrategicAtlas.settling(region, {}) }).placements.map(p => `${p.instance}@${JSON.stringify(p.bindings)}`);
  }
}

describe('the library drawn by identity', () => {
  const before = new Map(seeds.map(s => [s, Country.placed(s, library)]));
  it('places the same stories in the same places whatever order the library comes in', () => {
    for (const seed of seeds) { expect(Country.placed(seed, [...library].reverse())).toEqual(before.get(seed)!); }
  });
  it('moves no country where a scenario added is not placed, and in one where it is, takes one story\'s slot', () => {
    let placed = 0;
    for (const proto of library.filter(e => (e.manifest.kind ?? 'adventure') === 'adventure')) {
      const added: Entry = { ...proto, manifest: { ...proto.manifest, id: `${proto.manifest.id}_added`, instances: 1 } };
      for (const seed of seeds) {
        const after = Country.placed(seed, [...library, added]), old = before.get(seed)!;
        if (!after.some(p => /added\d*@/.test(p))) { expect(after).toEqual(old); continue; }
        placed++;
        // Its own placement, and the one story it outranked; what else moves contends for the same ground.
        expect(after.filter(p => !old.includes(p)).length).toBeLessThanOrEqual(4);
      }
    }
    expect(placed).toBeGreaterThan(0);
  });
});

describe('options dealt to holders by identity', () => {
  const pool = ['coin', 'letter', 'levy', 'preacher', 'veteran', 'find'], towns = ['s1', 's2', 's3', 's4'];
  const dealt = Draw.deal('r:threads', pool, towns);
  it('deals none twice, whatever order the pool and the holders come in', () => {
    expect(new Set(dealt.values()).size).toBe(towns.length);
    expect(Draw.deal('r:threads', [...pool].reverse(), [...towns].reverse())).toEqual(dealt);
  });
  it('moves only the holders that take an option added', () => {
    const more = Draw.deal('r:threads', [...pool, 'herald'], towns);
    const moved = towns.filter(t => more.get(t) !== dealt.get(t));
    expect(moved.every(t => more.get(t) === 'herald' || moved.some(u => dealt.get(u) === more.get(t)))).toBe(true);
    expect(moved.length).toBeLessThanOrEqual(2);
  });
  it('deals again once every option is dealt', () => {
    expect(Draw.deal('r:threads', ['coin', 'levy'], towns).size).toBe(towns.length);
    expect(Draw.deal('r:threads', [], towns).size).toBe(0);
  });
});
