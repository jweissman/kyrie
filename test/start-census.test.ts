import { describe, expect, it } from 'bun:test';
import { QuantityStarts } from '../scripts/quantity/starts';
import { SettlementArchetypes } from '../src/world/settlement-archetypes';

// A start of each terrain a first town is written for, begun as the page begins a new life (QuantityStarts.one: the
// census's own reading, OR-8735): its town has its basics (a bed, a trader, a healer) and an unusual site, the first
// dungeon is in its hex (two levels held, its way in within two hexes' walk of the town's heart), and it begins with
// situations of its own. The first of the census's seeds in each terrain, never one world pinned. A start a few
// seconds: CI's suite and the night's, never the push lane's ten seconds; the hundred are the night's world gate.
const firsts = [...SettlementArchetypes.terrains].sort().map(t => QuantityStarts.seeds(100)
  .find(s => QuantityStarts.drawn(s).terrain === t)!);
describe('a start of each terrain, begun', () => {
  it('has a town with its basics and an unusual site, a dungeon in the hex, a reason for coming and situations', async () => {
    for (const seed of firsts) {
      const s = await QuantityStarts.one(seed);
      expect([seed, s.basics, s.unusual.length > 0]).toEqual([seed, { bed: true, trader: true, healer: true }, true]);
      expect([seed, s.inHex, (s.dungeon?.held ?? 0) >= 2]).toEqual([seed, true, true]);
      expect([seed, !!s.origin && !s.opening, s.situations.length > 0]).toEqual([seed, true, true]);
    }
  }, 120_000);
});
