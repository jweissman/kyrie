import { expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { ReviewDelta } from '../../src/cli/review-delta';
import type { ReviewFrame } from '../../src/cli/review-types';
import type { ReviewProvenance } from '../../src/cli/review-provenance';
import { Tiny } from '../support/tiny';

// What a reviewed step gave the company is the company's alone: a neighbour's new cloth, and what a neighbour heard in
// the same step, had been told as come into the company's hands and learned (GR-13).
it('tells as gained and learned what the company came by, and not what somebody else did', async () => {
  const t = await Tiny.start(`Place yard "the yard" is room.
    Person reeve "the reeve" at yard { Role "a reeve". Species human. Level 1. Temperament obedient. Lair yard. }
    Kind cup_kind "a cup" is treasure worth 3 weighing 1. Item cup is cup_kind at yard. Item cloth is cup_kind at yard.
    Entity told: fact "The mill is sold.". Entity heard: fact "The miller is ill.".
    Company party "You" of 1 at yard. Goal false.`, { horizon: ['inhabitants', 'belongings'] });
  const before = t.world, frame = { aims: [], elapsed: 0 } as unknown as ReviewFrame;
  const after = before.apply([['ownedItem', 't__cup', 't__member_party_1'],
    ['ownedItem', 't__cloth', 't__member_reeve_person'], ['knows', 'party', 't__told'], ['knows', 't__reeve', 't__heard']]
    .map(([name, ...args]) => ({ kind: 'assert' as const, call: ModuleWriter.call(name!, ...args) })));
  const source = { kyr: () => ({ kind: 'unknown', reason: '' }) } as unknown as ReviewProvenance;
  const delta = new ReviewDelta(t.campaign, source)
    .of({ before, after, events: [], fired: [], frames: [frame, frame] });
  expect(delta.asserted).toEqual(expect.arrayContaining(['ownedItem(t__cloth, t__member_reeve_person)',
    'knows(t__reeve, t__heard)']));
  expect([delta.gained, delta.learned]).toEqual([['t__cup'], ['t__told']]);
});
