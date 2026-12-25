import { describe, expect, it } from 'bun:test';
import { AdventureCensus } from '../../scripts/adventure-census';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import kept from '../../ratchets.json';

// The corpus in the reference hex, counted on the reference seeds (OR-8125, scripts/adventure-census.ts): of the 60
// authored adventures, how many have a way in on the first country's land, in the first town's own hex, within two
// hexes of it, an entry the first town gives, and one given at once. Each held by a ratchet that only rises. First
// read (10 December, census-1210): on s0, s4 and s7 every one is placed in the country and led to by the first town
// one at a time, but none has its way in in the reference hex (three, five and five within two hexes), and one entry
// is open at once. The work of OR-8125 raises inHex toward the corpus, and its invariant holds: breadth stays latent,
// nothing of it enlarges the start or the first menu.
const ledger = kept as unknown as Record<string, { value: number }>;
describe('the corpus in the reference hex', () => {
  for (const seed of AdventureCensus.seeds) {
    it(`${seed}: placed, in the hex, near, findable and open no fewer than kept`, async () => {
      const now = await AdventureCensus.placed(seed, NodeBundleSource.shared);
      expect(now.corpus).toBe(60);
      for (const count of AdventureCensus.counts) {
        expect([count, now[count]]).toEqual([count, Math.max(now[count], ledger[`adventure-census.${seed}.${count}`]!.value)]);
      }
    }, 60000);
  }
  // Each step of a led life toward an adventure past the one before it (DR-385; walked in test/adventures-entered).
  it('says how far toward an adventure a life has come: its lead found, chosen, its way in come to, entered', () => {
    const lead = 'region__gate_lull_lead', green = 'region__s1_green', step = AdventureCensus.step.bind(AdventureCensus);
    const steps = [step(green, ['region__s1_ud_bring']), step(green, [`${lead}_asking`], 'region__s1_ud_bring'),
      step(green, [`${lead}_aim`], `${lead}_aim`), step('region__way_lull', [`${lead}_aim`], `${lead}_aim`),
      step('plull__march_road', [])];
    expect(steps).toEqual([...AdventureCensus.steps]);
    expect(steps.slice(1).every((s, i) => AdventureCensus.further(s, steps[i]!))).toBe(true);
  });
});
