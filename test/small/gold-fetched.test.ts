import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim toward someone who is to be handed a thing leads first to where the company was told that thing lies
// (ProcessSupplies.fetched; OR-11102): the levy's clerk would pay for the old king's torc, and with no torc in hand the
// aim had led to him, who had said so, and back to him from every door of the town.
const town = (leads: string) => `
  Place town "Glenwatch" is settlement at 0, 0.
  Place green "the market-place" is room within town at 0, 0 outdoors.
  Place forge "the forge" is room within town at 1, 0 indoors.
  Place foot "the foot of the hill" is room within town at 0, 1 outdoors.
  Place mound "the old king's mound" is site within town.
  Place mouth "the mouth of the mound" is room within mound at 0, 0 outdoors.
  Place chamber "the high chamber" is room within mound at 0, 1 indoors.
  Passage forgedoor "the forge door" is doorway between green and forge.
  Passage hill "the hill path" is path between green and foot.
  Passage sheepway "the sheep-way" is path between foot and mouth.
  Passage crawl "the low way in" is doorway between mouth and chamber.
  Kind torc "the king's torc" is treasure worth 60 weighing 5.
  Item ring "the king's torc" is torc at chamber.
  Person clerk "the clerk" at green { Role "the levy's clerk". Peaceable. }
  Relation paid(group).
  Entity told: fact "The clerk will pay for the torc of the old king, in his mound over the hill path.".
  Initially Assert established(told). Initially Assert knows(party, told).
  ${leads}
  Action pay(actor: group, site: place) "Hand the clerk the torc" {
    Requires able(actor) and at(actor, site) and at(clerk, site) and holding(actor, torc).
    On success { Spend torc from actor. Assert paid(actor). } }
  Objective levy when knows(party, told) and not paid(party) toward clerk "The clerk will pay for the king's torc.".
  Company party "You" of 1 at green.
  Goal paid(party).`;
const start = async (leads: string) =>
  (await Tiny.start(town(leads), { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('levy');
const gold = (t: Tiny) => t.gold.map(a => a.exit ?? a.command);
describe('an aim toward someone who is to be handed a thing', () => {
  it('leads to where the thing is said to lie, and back with it in hand', async () => {
    const t = await start('Initially Assert leadsTo(told, foot). Initially Assert leadsTo(told, mound).');
    expect(gold(t)).toEqual(['exit:t__foot']);
    await t.perform('go(t__hill,t__foot)');
    expect(gold(t)).toEqual(['exit:t__mouth']);
    await t.perform('go(t__sheepway,t__mouth)');
    expect(gold(t)).toEqual(['exit:t__chamber']);
    await t.perform('go(t__crawl,t__chamber)');
    await t.perform('take_item(t__ring,t__member_party_1)');
    expect(gold(t)).toEqual(['travel:t__green']);
  });
  it('leads to whoever it is toward where nothing told says where it lies', async () => {
    const t = await start('');
    await t.perform('go(t__forgedoor,t__forge)');
    expect(t.gold).toEqual([]);
  });
});
