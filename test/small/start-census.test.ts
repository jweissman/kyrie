import { describe, expect, it } from 'bun:test';
import { QuantityStarts } from '../../scripts/quantity/starts';
import { SettlementArchetypes } from '../../src/world/settlement-archetypes';
import { StockOpenings } from '../../src/world/stock-openings';
import ratchet from './start-census.baseline.json';

// A hundred starts rolled and sampled (the owner, 19 December; OR-8735), as each is drawn before any world is written:
// the seeds the night's census begins its lives on (scripts/quantity/starts.ts), each a new life's as the title draws
// it, read for its first country's terrain, its first town's archetype and the opening chosen for it. The terrains
// and openings begun in are held by a ratchet that only rises (start-census.baseline.json); every terrain a first
// town is written for is begun in, and every start is the reference game's, a town of an archetype. What each start
// holds once begun (its town's basics, a dungeon in its hex) is the night's (test/start-census, the world gate).
describe('a hundred starts, drawn', () => {
  const drawn = QuantityStarts.seeds(100).map(s => QuantityStarts.drawn(s));
  it('begins in the reference game every time, in every terrain a first town is written for', () => {
    expect(drawn.length).toBe(100);
    expect(drawn.filter(d => !d.archetype)).toEqual([]);
    expect([...new Set(drawn.map(d => d.terrain))].sort()).toEqual([...SettlementArchetypes.terrains].sort());
  });
  it('holds the terrains and openings begun in, never fewer', () => {
    expect(QuantityStarts.terrainsMet(drawn).value).toBeGreaterThanOrEqual(ratchet.terrains);
    expect(QuantityStarts.openingsMet(drawn).value).toBeGreaterThanOrEqual(ratchet.openings);
    // Every opening begun in is one of the library's, and the drawable ones alone.
    expect(drawn.every(d => d.opening && StockOpenings.drawable.includes(d.opening))).toBe(true);
  });
  // The first town's encounters, one of each kind drawn from uneasy.kyrt's repertoire by the world's seed (OR-8754):
  // every one drawn somewhere among the hundred, and no kind the same in every start.
  it('draws the town\'s encounters from the repertoire, never fewer kinds met', () => {
    expect(QuantityStarts.sitesMet(drawn).value).toBeGreaterThanOrEqual(ratchet.encounters);
    expect(drawn.every(d => d.encounters.length === 3)).toBe(true);
    for (const at of [0, 1, 2]) { expect(new Set(drawn.map(d => d.encounters[at])).size).toBeGreaterThan(1); }
  });
  it('draws the same hundred every time, none twice', () => {
    expect(QuantityStarts.seeds(100)).toEqual(drawn.map(d => d.seed));
    expect(new Set(drawn.map(d => d.seed)).size).toBe(100);
  });
});
