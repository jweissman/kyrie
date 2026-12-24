import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// One alone, about to be led into a site with someone at its door who would go along, is led to ask them first
// (AimFriend; OR-11102): two led lives of sixteen had gone in past Hob at the stair, out again when what was there was
// beyond one alone, and only then to him.
const door = (more: string) => `
  Place wood "the wood" is wilderness at 0, 0.
  Place stair "the stair" is room within wood at 0, 0 outdoors.
  Place barrow "the barrow" is site within wood.
  Place hall "the hall" is room within barrow at 0, 0 indoors.
  Passage down "the way in" is doorway between stair and hall.
  Person hob "Hob" at stair { Role "a woodcutter out of work". Ancestry human. Calling warrior. Peaceable. }
  Initially Assert willing(hob, party). Initially Set hire(hob) to 0.
  Objective see when not been(party, hall) toward hall "See what is in the barrow's hall.".
  Company party "You" of 1 at stair. ${more}
  Goal been(party, hall).`;
const start = async (more = '') => (await Tiny.start(door(more), { horizon: ['people'] })).follow('see');
describe('someone at a door who would go along', () => {
  it('is asked before one alone goes in, and the way in is gold once they have come', async () => {
    const t = await start(), [first] = t.gold;
    expect(first?.for).toBe('recruit(t__hob)');
    expect(t.glance.need).toEqual(['You are alone, and the barrow is next: ask Hob to go with you first.']);
    await t.perform(first!.for!);
    expect(t.gold.map(a => a.exit)).toEqual(['exit:t__hall']);
  });
  it('is not gold for a company that is more than one', async () => {
    const t = await start(`Person mab "Mab" at stair { Role "your cousin". Ancestry human. Peaceable. }
      Initially Assert travelsWith(mab, party).`);
    expect(t.gold.map(a => a.exit)).toEqual(['exit:t__hall']);
  });
  it('is not asked before a way already walked alone', async () => {
    const t = await start(`Place vault "the vault" is room within barrow at 0, 1 indoors.
      Passage arch "the arch" is doorway between hall and vault.
      Objective further when not been(party, vault) toward vault "See what is in the barrow's vault.".`);
    await t.follow('further');
    expect(t.gold.map(a => a.for)).toEqual(['recruit(t__hob)']);
    for (const to of ['hall', 'stair']) { await t.perform(`go(t__down,t__${to})`); }
    expect(t.gold.map(a => a.exit)).toEqual(['exit:t__hall']);
  });
});
