import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Composition } from '../../src/world/compose/composition';
import { Ledger } from '../../src/world/compose/ledger';
import { RegionWays, type WaysKept } from '../../src/world/compose/region-ways';

// A ledger kept beside its country (RegionHeld, OR-7850) made again from its commitments and its regions' ways is the
// ledger as it was assembled: the same facts, in the order they were committed, and the same hours between places.
describe('a ledger made again from its commitments', () => {
  // A town of two rooms, a moor of one, two watches of road out and one back, and a fen no way goes to.
  const ways: WaysKept = { rooms: [['green', 'green', 'town'], ['inn', '', 'town'], ['rim', 'rim', 'moor'],
    ['mire', 'mire', 'fen']], ways: [['inn', 'green', 1], ['green', 'inn', 1], ['green', 'rim', 12], ['rim', 'inn', 6]],
  exported: ['green', 'town', 'rim', 'moor', 'mire', 'fen'] };
  it('holds what the ledger assembled held, in its order', async () => {
    const vocabulary = await Composition.vocabulary(Content.vocabulary(), NodeBundleSource.shared);
    const made = new Ledger(vocabulary), by = { by: 'ledger-restore' };
    made.commit('settlement', ['town'], by); made.commit('wilds', ['moor'], by);
    made.know(ways);
    made.commit('quiet', ['moor'], by); made.commit('settlement', ['town'], by);
    const again = Ledger.restore(vocabulary, structuredClone(made.commitments), structuredClone(made.ways));
    expect(again.commitments).toEqual(made.commitments);
    expect(again.world.describe()).toEqual(made.world.describe());
    expect(again.world.sameAs(made.world)).toBe(true);
    expect(again.holds('quiet', 'moor')).toBe(true);
    expect([again.number('hours', 'town', 'moor'), again.number('hours', 'moor', 'town')]).toEqual([2, 1]);
  });
  it('reckons the hours when asked: rounded up, by the nearest room, a world apart with no way, none to itself', () => {
    const w = new RegionWays(ways);
    expect([w.hours('green', 'rim'), w.hours('rim', 'green'), w.hours('rim', 'town')]).toEqual([2, 2, 1]);
    expect([w.hours('town', 'fen'), w.hours('fen', 'mire')]).toEqual([999, 0]);
    expect([w.hours('town', 'town'), w.hours('town', 'elsewhere'), w.hours('inn', 'rim')]).toEqual([undefined, undefined, undefined]);
  });
});
