import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Interruption } from '../../src/campaign/interruption';
import { ToldContract } from '../support/told-contract';

// A night let is paid for and eaten as it is taken, and slept through after: one that somebody broke into was told as
// slept long all the same ("You … sleep long, under a roof. The man with the adze comes at you!": the experience
// gate's ranger, at the shrine; OR-11681). It is told as a rest broken, as a camp's is; a night nobody breaks, in its
// own words.
const inn = (comes: boolean) => `
  Place taproom "the taproom" is room indoors.
  Place yard "the yard" is room.
  Passage door "the yard door" is path between yard and taproom.
  Company party "You" of 1 at taproom. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at taproom { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Person thief "a man with an adze" at yard { Species human. Peaceable. }
  ${comes ? `Rule breaks when watch(clock) >= 20 once { Retract peaceable(thief). Retract at(thief, yard).
    Assert at(thief, taproom). Assert assails(thief, party). }` : ''}
  Goal false.`;
const night = async (comes: boolean) => {
  const t = await Tiny.start(inn(comes), { horizon: ['services', 'inhabitants'] });
  await t.play('?^Turn to Branwen', '^Take a pallet by the fire');
  const event = t.campaign.history.find(e => e.action.includes('take_lodging'))!;
  return { event, broken: ToldContract.rested(t.campaign, event, [{ text: event.response ?? '' }] as never) };
};
it('a night in a bed, broken into, is told as a rest broken, and one that is not in its own words', async () => {
  const cut = await night(true), whole = await night(false);
  const told = cut.event.response ?? '';
  expect([!!cut.event.cut, told.startsWith(Interruption.unrested), cut.broken]).toEqual([true, true, []]);
  expect(told).not.toContain('sleep long');
  expect([!!whole.event.cut, whole.event.response]).toEqual([false,
    'You eat what is put in front of you, and sleep long, under a roof.']);
});
