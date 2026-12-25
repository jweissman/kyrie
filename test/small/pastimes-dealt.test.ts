import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { Tiny } from '../support/tiny';
import { RegionPastimes } from '../../src/world/region-pastimes';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { RegionWriter } from '../../src/world/region-writer';
import { WorldAssembler } from '../../src/world/world-assembler';

// The small pleasures of data/generation/scenes/pastimes.json (OR-11379) are to be met: each is a situation of the
// library, stands at some place of the countries a life is likely to see, and never twice in one; and one on a road
// waits for a company that stops there, begun by no journey going by. What each is like is its pin's
// (test/features/pleasure).
const countries = [['s0', [0, 0]], ['iscoed', [0, 0]], ['a1', [0, 0]], ['a1', [-1, 0]], ['a1', [0, 1]],
  ['a1', [0, -1]]] as [string, [number, number]][];
const table = Object.entries(RegionPastimes.table).filter(([, t]) => typeof t === 'object');
describe('small pleasures dealt about a country', () => {
  it('are each a situation of the library, and each stand somewhere, none twice in a country', () => {
    const bricks = table.flatMap(([, t]) => [...t.day ?? [], ...t.night ?? []]), met = new Set<string>();
    expect(new Set(bricks).size).toBe(bricks.length);
    expect(bricks.filter(b => !existsSync(`data/situations/${b}/situation.scene`))).toEqual([]);
    for (const [seed, at] of countries) {
      const region = WorldAssembler.region(seed, at), dealt = RegionPastimes.of(region);
      expect([seed, at, new Set(dealt.map(p => p.brick)).size]).toEqual([seed, at, dealt.length]);
      expect(new Set(dealt.map(p => `${p.at} ${p.hour}`)).size).toBe(dealt.length);
      for (const p of dealt) { met.add(p.brick); }
      const kyr = RegionPastimes.lines(region).join('\n');
      for (const { brick } of dealt) { expect(kyr).toContain(` of ${brick} at `); }
      // Those of the wild, and a companion's by day, which are staged wherever they first can be.
      const { wild, company } = RegionPastimes.table;
      for (const b of [...wild.day ?? [], ...wild.night ?? [], ...company.day ?? []]) {
        expect(kyr).toContain(` of ${b} at ?here `); met.add(b);
      }
    }
    expect(bricks.filter(b => !met.has(b))).toEqual([]);
  });
  it('stand at places the country has, with whoever keeps them', () => {
    for (const [seed, at] of countries.slice(0, 3)) {
      const region = WorldAssembler.region(seed, at);
      const source = RegionWriter.source(region, null, {}, CanonVocabulary.context());
      const lacks = RegionPastimes.of(region).filter(p => !source.includes(`Place ${p.at} `)
        || (p.keeper && !source.includes(`Person ${p.keeper} `)));
      expect([seed, lacks.map(p => `${p.brick} at ${p.at}`)]).toEqual([seed, []]);
    }
  });
  it('keep out of the first hour: none in the town a kept world begins in, and a drawn one\'s after a night', () => {
    expect(RegionPastimes.of(WorldAssembler.region('iscoed', [0, 0])).filter(p => /^s1_(?!.*_way$)/.test(p.at))).toEqual([]);
    const lines = RegionPastimes.lines(WorldAssembler.region('s0', [0, 0]));
    const first = lines.filter(l => /Stage s1_(taproom|green|shrine|shop|waterside|lanes|fields)_/.test(l));
    expect(first.length).toBeGreaterThan(0);
    expect(first.filter(l => !l.includes('day(clock) >= 2'))).toEqual([]);
  });
  it('are begun on a road by a company that stops there, and by none that goes by', async () => {
    const t = await Tiny.start(['Place inn "the inn" is room at 2, 0 indoors.', 'Place r_way "the road" is room at 1, 0 outdoors.',
      'Place mill "the mill" is room at 0, 0 outdoors.', 'Passage out "the road" is path between inn and r_way taking 1 hours.',
      'Passage on "the road" is path between r_way and mill taking 1 hours.', 'Company party "You" of 1 at inn.',
      ...RegionPastimes.written({ at: 'r_way', brick: 'nine-ducklings', ground: 'lane', hour: 'day' })].join('\n'),
    { horizon: ['bonds', 'belongings', 'inhabitants', 'care', 'probing', 'needs'], seed: 'road' });
    await t.play('To the road', 'To the mill');
    expect(t.where()).toBe('t__mill');
    await t.play('To the road');
    expect(t.journey.seen()).not.toMatch(/ducklings/);
    await t.play('Wait a while');
    expect(t.journey.seen()).toMatch(/A duck is taking nine ducklings over the cart-track/);
  });
});
