import { describe, expect, it } from 'bun:test';
import { RandomStreams } from '../../src/rules/random-streams';
import { WorldAssembler, type Entry } from '../../src/world/world-assembler';
import type { Region } from '../../src/world/region-writer';
import { Terrain } from '../../src/world/land/terrain';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';

it('places the recurrent arcology on real unclaimed ground despite the unique-adventure exclusion list', async () => {
  const entries = await WorldAssembler.library(NodeBundleSource.shared, WorldAssembler.recurrent);
  expect(entries.map(e => e.manifest.id)).toContain('arcology');
  const installed = new Set<string>();
  for (let n = 0; n < 12; n++) {
    const region: Region = { name: `Country ${n}`, terrain: 'hills', ancestry: 'human', domain: 'craft',
      deity: 'berem', wonder: { kind: 'spring', description: 'a spring' },
      settlements: [{ id: 's0', name: 'Bookhaven', size: 'town', trade: 'grain', inn: 'the Dry Page',
        innkeeper: 'Wat', priest: 'Ann', merchant: 'Meg', traveller: 'Hal', calling: 'warrior', cell: 0 }],
      sites: [{ id: 'w0', name: 'the old dwelling', kind: 'ruin', hours: 1, cell: 10 }],
      atlas: { land: Terrain.make(`recurrence-${n}`, 'hills', { width: 5, height: 5 }),
        seats: [], ways: [], rivers: [], lakes: [], zones: [], borders: [] } };
    const placed = WorldAssembler.settle(region, [], { seed: `country-${n}`, rid: `r${n}`, rounds: [0, 0],
      exclude: ['arcology'], standing: entries }).placements;
    expect(placed).toHaveLength(1);
    expect(placed[0]).toMatchObject({ scenario: 'arcology', rid: `r${n}`, bindings: { works: 'w0' } });
    expect(placed[0]!.modules.every(id => !installed.has(id))).toBe(true);
    placed[0]!.modules.forEach(id => installed.add(id));
  }
});

describe('a weighted scenario library', () => {
  const entry = (id: string, weight: number, terrain?: string): Entry => ({
    path: id, manifest: { version: 1, id, name: id, weight, places: {}, modules: [],
      ...terrain ? { context: { terrain: [terrain] } } : {} },
  });
  const open = [entry('drover', 3), entry('fever', 3), entry('oldcoin', 2), entry('quarrel', 3), entry('disputation', 2)];
  const ditch = entry('ditch', 1), context = { terrain: 'forest' };
  it('changes a draw only when the new scenario wins it', () => {
    const won = new Set<string>();
    for (let i = 0; i < 128; i++) {
      const seed = RandomStreams.key(String(i), 'world', 'town', 0);
      const before = WorldAssembler.choose(open, context, seed);
      const after = WorldAssembler.choose([...open, ditch], context, seed)!;
      won.add(after.manifest.id);
      if (after !== ditch) { expect(after).toBe(before!); }
      expect(WorldAssembler.choose([...open].reverse(), context, seed)).toBe(before!);
      expect(WorldAssembler.choose([...open, entry('ice', 100, 'tundra')], context, seed)).toBe(before!);
    }
    expect(won.size).toBe(open.length + 1);
    expect(WorldAssembler.choose([], context, 'empty')).toBeUndefined();
  });
  it('retries the same slot when the winning story needs a city the country lacks', () => {
    const city = entry('court', 1000);
    city.manifest.places = { town: { settlement: 'seat:absent' } };
    const seed = 'without-a-city';
    const key = RandomStreams.key(seed, 'world', 'scenario', 0);
    const stories = [...open, city];
    expect(WorldAssembler.choose(stories, context, key)).toBe(city);
    const region: Region = { name: 'Wood', terrain: 'forest', ancestry: 'human', domain: 'craft',
      deity: 'berem', wonder: { kind: 'spring', description: 'a spring' }, settlements: [], sites: [] };
    const draw = (entries: Entry[]) => WorldAssembler.settle(structuredClone(region), entries,
      { seed, rid: 'r0', rounds: [2, 0], exclude: [] }).placements;
    const expected = draw(open);
    expect(expected).toHaveLength(2);
    expect(draw(stories)).toEqual(expected);
    expect(draw([city])).toEqual([]);
  });
  it('keeps the declared odds when each entry draws independently', () => {
    const entries = [entry('stead', 1), entry('bridge', 3)];
    let bridge = 0;
    for (let i = 0; i < 2048; i++) {
      if (WorldAssembler.choose(entries, context, String(i)) === entries[1]) { bridge++; }
    }
    expect(bridge / 2048).toBeGreaterThan(0.70);
    expect(bridge / 2048).toBeLessThan(0.80);
  });
});
