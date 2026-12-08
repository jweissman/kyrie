import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Composition } from '../../src/world/compose/composition';
import { Ledger } from '../../src/world/compose/ledger';

// A ledger kept beside its country (RegionHeld, OR-7850) made again from its commitments is the ledger as it was
// assembled: the same facts and measures, in the order they were committed, and the same commitments; made in one
// pass (a measure looked for among every commitment before it had taken twelve seconds for a country's distances).
describe('a ledger made again from its commitments', () => {
  it('holds what the ledger assembled held, in its order', async () => {
    const vocabulary = await Composition.vocabulary(Content.vocabulary(), NodeBundleSource.shared);
    const made = new Ledger(vocabulary), by = { by: 'ledger-restore' };
    made.commit('settlement', ['town'], by); made.commit('wilds', ['moor'], by);
    made.measure('hours', ['town', 'moor'], 3, by);
    made.measures([{ fact: 'hours', args: ['moor', 'town'], value: 3 }, { fact: 'hours', args: ['town', 'fen'], value: 5 }],
      by);
    made.commit('quiet', ['moor'], by); made.commit('settlement', ['town'], by);
    const again = Ledger.restore(vocabulary, structuredClone(made.commitments));
    expect(again.commitments).toEqual(made.commitments);
    expect(again.world.describe()).toEqual(made.world.describe());
    expect(again.world.sameAs(made.world)).toBe(true);
    expect([again.number('hours', 'town', 'fen'), again.holds('quiet', 'moor')]).toEqual([5, true]);
  });
});
