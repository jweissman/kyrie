import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Who acts is who is told of, in what comes of an act too: the one who plays felled, the meal of the hour after is not
// theirs ("You eat a ration (none left).", the mage senseless on the choir's floor: impatient-presser-v3-10, P100;
// OR-13158). A shaft whose boards give way under the first of two, near enough the hour of the company's meal.
const pit = (harm: string) => `
  Place mouth "the mouth" is room indoors.
  Place shaft "the air shaft" is room indoors.
  Passage way_in "the way in" is path between mouth and shaft.
  Hazard drop "The ground gives way" means "Deal ${harm} bludgeoning damage to ally.".
  Thing boards "the boards" on way_in is scenery {
    State set dangerous "The boards ring hollow.".
    State sprung "The boards are down.".
    Hurts with drop when set then sprung.
  }
  Initially Assert state(boards, set).
  Company party "You" of 2 at mouth.
  Initially Set quantity(party, rations) to 1.
  Goal false.`;
const party = ['Alma', 'Bertil'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const }));

describe('a meal come due as somebody falls', () => {
  const eaten = async (harm: string) => {
    const t = await Tiny.start(pit(harm), { party, horizon: ['conflict', 'probing', 'inhabitants', 'needs'] });
    t.journey.set('nextMeal', 1, 'party');
    await t.perform('risk(t__boards,t__member_party_1)');
    const told = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    return [t.campaign.fighters[0]!.hp > 0, told.filter(x => /ration/.test(x))];
  };
  it('is eaten by whoever is still up', async () => {
    expect(await eaten('40')).toEqual([false, ['Bertil eats a ration (none left).']]);
    expect(await eaten('1')).toEqual([true, ['You eat a ration (none left).']]);
  });
});
