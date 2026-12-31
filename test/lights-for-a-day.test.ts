import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { ModuleWriter, type Call } from 'kyr-lang';

// One torch burns an hour, and a company led to buy one at each homecoming was home again within the hour: s0's
// warrior and her thief came up out of the second floor five times each for a light, a hundred coin in the purse, in
// rows that said "Out to the church" and no more (OR-13726). With none left it is led to lights for a day, bought at a
// press; and on its way out for one, each row says what for.
const land = `
  Place town "Lowmouth" is settlement.
  Place green "the landing" is room within town outdoors.
  Place shop "the chandler's" is room within town indoors.
  Place mine "the old workings" is site.
  Place mouth "the mouth" is room within mine outdoors.
  Place adit "the adit" is room within mine underground.
  Place deep "the deep level" is room within mine underground.
  Passage shop_door "the chandler's door" is door between green and shop.
  Passage track "the track" is path between green and mouth.
  Passage timber "the timbers" is passage between mouth and adit.
  Passage drift "the drift" is passage between adit and deep.
  Initially Assert unlit(adit). Initially Assert unlit(deep).
  Person nell "Nell" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she. Sells torch for 2 coin from 9. }
  Company party "You" of 1 at green.
  Objective down when not been(party, deep) toward deep "Go down to {deep}.".
  Goal false.`;
const home = async (coin: number) => {
  const t = await Tiny.start(`${land} Initially Set quantity(party, gold) to ${coin}.`, { horizon: ['services', 'exploring'],
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', outfit: 'own' }] });
  t.follow('down');
  await t.play('To the mouth', 'To the adit');
  return t;
};
const held = (t: Tiny, who: string, what: string) => t.world.number(ModuleWriter.call('quantity', who, what));
const gold = (t: Tiny) => t.gold.map(a => a.label);
const torches = (t: Tiny, had: (item: string) => Call) => Array.from({ length: 9 }, (_, i) => `t__nell_torch_${i + 1}`)
  .filter(item => t.world.test(had(item))).length;
const lights = (t: Tiny) => torches(t, i => ModuleWriter.call('ownedItem', i, 't__member_party_1'));
describe('a light sought, the last one out', () => {
  it('is said on every row that leads to it, and bought for a day at one press', async () => {
    const t = await home(9), rows: string[] = [];
    for (let n = 0; n < 4 && !gold(t)[0]?.startsWith('Buy'); n++) { rows.push(...gold(t)); await t.perform(t.gold[0]!.command!); }
    expect(rows).toEqual(['Out to the landing, for a light', "To the chandler's, for a light"]);
    expect(gold(t)).toEqual(['Buy three torches from Nell · 6 coin']);
    await t.perform(t.gold[0]!.command!);
    expect([lights(t), held(t, 'party', 'gold')]).toEqual([3, 3]);
    // Each is off the shelf, and there is no more of a want: one at a time from now, by whoever would.
    expect(torches(t, i => ModuleWriter.call('forSale', i))).toBe(6);
    expect(gold(t)).toEqual(['To the landing']);
  });
  it('is as many as the coin is for', async () => {
    const t = await home(5);
    await t.play('To the mouth', 'To the landing', "To the chandler's");
    expect(gold(t)).toEqual(['Buy two torches from Nell · 4 coin']);
  });
});
