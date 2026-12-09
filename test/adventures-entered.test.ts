import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';
import { AdventureCensus } from '../scripts/adventure-census';
import kept from '../ratchets.json';

// A measure of the corpus rather than of a change (test/lanes.json's night): moved out of test/gold-rounds, where its
// three seeds' walks (about 85 seconds each) had held up a branch's run (12 December).
// The corpus entered (OR-8125, the census's third count beside test/small/adventure-census's): on each reference seed a
// commoner ranger and a hero warrior followed by the page's leads alone for 200 moves, the adventures whose way in the
// company stood at (installed: Frontier.province). Held by a ratchet that only rises. First read (10 December,
// census-1210): s0 none, s4 none, s7 one (tallow, the ranger's).
describe('the corpus entered by led lives on the reference seeds', () => {
  const ledger = kept as unknown as Record<string, { value: number }>;
  for (const seed of AdventureCensus.seeds) {
    it(`${seed}: no fewer adventures entered than kept`, async () => {
      const entered = new Set<string>();
      for (const [standing, calling] of [['commoner', 'ranger'], ['hero', 'warrior']] as const) {
        const r = await GoldRounds.walk({ seed, standing, calling }, 200);
        for (const id of AdventureCensus.entered(r.installed.map(id => ({ id })))) { entered.add(id); }
      }
      expect(entered.size).toBeGreaterThanOrEqual(ledger[`adventure-census.${seed}.entered`]!.value);
    }, 600000);
  }
});
