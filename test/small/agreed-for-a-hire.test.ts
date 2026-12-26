import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Somebody asked along who says yes for more than the purse holds (25 December: a trader of a first town said "Then I
// come", and was in no company, with no word why). What the purse cannot meet is offered nowhere (Withheld), so what
// they wait for is told as they say it; and the asking stands in their talk once the coin is there.
const shop = (gold: number) => `
  Place shop "the shop" is room.
  Company party "You" of 1 at shop.
  Person fendrel "Fendrel" at shop { Role "a trader". Ancestry human. Peaceable. Pronouns he. }
  Topic come with fendrel "Ask Fendrel to come along" when true once {
    Says "'Twenty coin to cover the counter,' says Fendrel. 'Then I come.'".
    On discuss { Set hire(fendrel) to 20. Assert willing(fendrel, actor). }
  }
  Action find_purse(actor: group, site: place) "Pick up the purse" at shop { On success { Increase quantity(actor, gold) by 20. } }
  Initially Set quantity(party, gold) to ${gold}.
  Goal false.`;
const asked = async (gold: number, more = '', horizon: string[] = []) => {
  const t = await Tiny.start(shop(gold) + more, { horizon: ['conflict', ...horizon], party: [{ name: 'Oswy', raceId: 'human', classId: 'warrior' }] });
  await t.play('Talk to Fendrel');
  return t.perform('t__come');
};
const told = (t: Tiny) => t.leaf.exchange!.lines.map(l => l.text).slice(1);
const join = 'Ask Fendrel to join the company';

it('is told what they will come for where the purse is short of it, and is asked in once it is not', async () => {
  const poor = await asked(5);
  expect([told(poor), poor.journey.offers(join)]).toEqual([['Fendrel will come for 20 coin, and you have 5.'], false]);
  await poor.play('Take your leave', 'Pick up the purse', 'Talk to Fendrel', join);
  expect(poor.world.related('travelsWith').map(r => r.args)).toEqual([['t__fendrel', 'party']]);
});
it('is told nothing of it where the coin is there, the asking standing in their talk', async () => {
  const t = await asked(30);
  expect([told(t), t.journey.offers(join)]).toEqual([[], true]);
});
// A dealer keeps coin in the house, and has it again by morning (belongings.kyr's purse). Come along, they keep none
// apart from the company's: Cillian of Valestead hired out of his shop, the first night slept after had stopped the
// game (s12's mage led a hundred moves, 26 December).
it('keeps no purse of a house they have left, and the company sleeps on', async () => {
  const t = await asked(30, '\n  Initially Assert buysValuables(fendrel). Initially Set purse(fendrel) to 400.',
    ['belongings']);
  await t.play(join);
  for (const until of ['wait_for_dark', 'wait_for_light', 'wait_for_dark']) { await t.perform(until); }
  expect(t.world.related('travelsWith').map(r => r.args)).toEqual([['t__fendrel', 'party']]);
});
