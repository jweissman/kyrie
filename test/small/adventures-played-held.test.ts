import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Countries } from '../../src/world/countries';
import type { Held } from '../support/adventure-census';

// The adventures played census's ratchet (test/adventures-played-census.json; test/support/adventure-census) read
// whole without playing: it counts every province the first town leads to, its counts entered and ended are those its
// named stalls leave, and each stall names its row, which the buglist holds. The shards
// (test/adventures-played-census-1…4) play them in CI's suite.
describe('the adventures played census, held', () => {
  it('counts every led province, and its counts are what its stalls leave', () => {
    const held = JSON.parse(readFileSync('test/adventures-played-census.json', 'utf8')) as Held;
    const stalls = Object.entries(held.stalls), bugs = readFileSync('doc/architecture/bugs.md', 'utf8');
    expect(held.adventures).toBe(Countries.provinces.filter(c => c.lead).length);
    expect(stalls.every(([c]) => Countries.provinces.some(p => p.id === c))).toBe(true);
    expect(held.entered).toBe(held.adventures - stalls.filter(([, s]) => !s.entered).length);
    expect(held.ended).toBe(held.adventures - stalls.length);
    expect(stalls.filter(([, s]) => !/^OR-\d+$/.test(s.row) || !bugs.includes(`| ${s.row} |`)).map(([c]) => c))
      .toEqual([]);
  });
});
