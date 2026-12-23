import { describe, expect, it } from 'bun:test';
import { QuantityHands } from '../../scripts/quantity/hands';
import type { Stager } from '../../scripts/quantity/staging';
import { Tiny } from '../support/tiny';

// The careful player takes a hand for hire where its next fight is one it refuses (OR-10543,
// scripts/quantity/hands.ts). The reference lives s9 and s10 had gone down three times running past a band they would
// not fight, and come home poorer, with a traveller at the house's fire asking six coin.
const town = (purse: number) => `Module region "The house" {
  Place s1_taproom "the taproom" is room. Place s1_green "the green" is room outdoors.
  Passage s1_door "the door" is door between s1_taproom and s1_green. Company party "You" of 1 at s1_taproom.
  Person s1_veteran "Tolley" at s1_taproom { Role "an old hand". Peaceable. }
  Person s1_traveller "Laban" at s1_taproom { Role "a traveller". Peaceable. }
  Person s1_away "Lambert" at s1_green { Role "a traveller". Peaceable. }
  Initially Set hire(s1_veteran) to 300. Initially Set hire(s1_traveller) to 6. Initially Set hire(s1_away) to 1.
  Initially Assert willing(s1_veteran, party). Initially Assert willing(s1_away, party).
  Topic s1_traveller_brings with s1_traveller "Ask {s1_traveller} whether they would come along" when true once {
    Says "'Six coin, and my board.'".
    On discuss { Assert willing(s1_traveller, actor). }
  }
  Initially Set quantity(party, gold) to ${purse}.
}`;
const prepared = async (purse: number, ...trips: [avoided: number, turned: string][]) => {
  const t = await Tiny.start(town(purse), { horizon: ['services'],
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  const player = { ids: () => t.journey.choices().map(c => c.command), walk: () => Promise.resolve(),
    act: async (_: unknown, id: string) => { await t.perform(id); return true; } } as unknown as Stager;
  for (const [avoided, turned] of trips) { QuantityHands.came(t.session, { approach: { avoided, turned } }); }
  // Asked for twice, as before each of two trips.
  for (let i = 0; i < 2; i++) { await QuantityHands.take(t.session, player); }
  const w = t.campaign.world;
  return { gold: w.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] }),
    with: w.related('travelsWith').filter(r => r.args[1] === 'party').map(r => r.args[0]) };
};
describe('a hand for hire, taken by the careful player', () => {
  it('is asked and taken on at a price the purse holds, once the last trip ended at a fight refused', async () => {
    expect(await prepared(65, [1, 'nothing on'])).toEqual({ gold: 59, with: ['region__s1_traveller'] });
    // The Company's old hand is not one of them, whatever the purse: she is saved for (enlist, in staging.ts).
    expect(await prepared(400, [1, 'nothing on'])).toEqual({ gold: 394, with: ['region__s1_traveller'] });
  });
  it('is left where the company has a fight it would take, or not the price', async () => {
    expect(await prepared(65, [1, 'nothing on'], [2, 'steps'])).toEqual({ gold: 65, with: [] });
    expect(await prepared(65, [0, 'nothing on'])).toEqual({ gold: 65, with: [] });
    expect(await prepared(5, [1, 'beyond'])).toEqual({ gold: 5, with: [] });
  });
});
