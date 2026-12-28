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
// A house whose Company stands its hand free to whoever asks after the one of theirs who is not up, and a wolf that
// has sent the company back.
const company = (wolves: number, sent = true) => `Module region "The house" {
  Place s1_taproom "the taproom" is room. Place s1_den "the den" is room.
  Passage s1_way "the way" is passage between s1_taproom and s1_den. Company party "You" of 1 at s1_taproom.
  Person s1_wolf "the wolf" at s1_den { Role "a wolf". Species dog. Numbers ${wolves}. Level 1. Temperament territorial. }
  Person s1_keeper "Imogen" at s1_taproom { Role "a keeper". Peaceable. }
  Person s1_cohand "Juliana" at s1_taproom { Role "a tally-hand". Peaceable. }
  Relation s1_stood(group). Initially Set hire(s1_cohand) to 20. ${sent ? 'Initially Assert sentHome(party, s1_wolf).' : ''}
  Topic s1_stands with s1_keeper "Ask {s1_keeper} after Swein" when true once {
    Says "'Juliana would go.'".
    On discuss { Assert s1_stood(actor). }
  }
  Action s1_take_hand(actor: group, site: place) "Ask {s1_cohand} to go down with you, on the Company" {
    Requires able(actor) and company(actor) and at(actor, site) and at(s1_cohand, site) and s1_stood(actor).
    On success { Retract at(s1_cohand, site). Assert travelsWith(s1_cohand, actor). }
  }
  Initially Set quantity(party, gold) to 5.
}`;
const joined = async (wolves: number, sent?: boolean) => {
  const t = await Tiny.start(company(wolves, sent), { horizon: ['services', 'bonds', 'conflict', 'inhabitants'],
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
  await QuantityHands.take(t.session, { ids: () => t.journey.choices().map(c => c.command),
    walk: () => Promise.resolve(),
    act: async (_: unknown, id: string) => { await t.perform(id); return true; } } as unknown as Stager);
  return t.campaign.world.related('travelsWith').filter(r => r.args[1] === 'party').map(r => r.args[0]);
};
describe('the hand that the Company stands free (OR-13005)', () => {
  it('is asked for by a company sent back by a band that it still would not fight', async () => {
    expect(await joined(5)).toEqual(['region__s1_cohand']);
  });
  it('is left where nothing sent the company back, or it would fight them now', async () => {
    expect([await joined(5, false), await joined(1)]).toEqual([[], []]);
  });
});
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
