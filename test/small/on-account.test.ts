import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { HonestPlayer } from '../support/honest-player';

// A dear thing had for half its price, the rest owed by a day: a proof for OR-11670, its rules written here and
// nowhere in the game (doc/architecture/mission-22/beta/2026-12-26-worth-saving-for.md). What was in doubt is whether
// the page alone carries the errand, since an aim waits on coin it cannot say how to come by. Three aims in turn do it:
// out to where something may be had while there is nothing to pay with, home once what is carried would fetch it, and
// to the counter with the coin in hand. With the last alone, said from the first, the page keeps the company at the
// counter with nothing to pay.
const account = `
  Measure askedDown(item). Relation accountWith(group, group).
  Measure accountOwed(group, group). Measure accountDue(group, group).
  Action take_on_account(actor: group, find: item, form: itemkind, recipient: member, merchant: group, site: place)
    "Take {find} on account of {merchant}, {askedDown(find)} coin now" {
    Requires able(actor) and at(actor, site) and at(find, site) and forSale(find) and itemKind(find, form)
      and memberOf(recipient, actor) and awake(recipient) and soldBy(find, merchant) and able(merchant)
      and at(merchant, site) and distinct(actor, merchant) and not refusesService(merchant, actor)
      and askedDown(find) > 0 and quantity(actor, gold) < price(find) and quantity(actor, gold) >= askedDown(find)
      and not accountWith(merchant, actor).
    Time 3 minutes. Resolve acquire(find, form, recipient).
    On success { Set accountOwed(merchant, actor) to price(find) - askedDown(find).
      Decrease quantity(actor, gold) by askedDown(find). Set accountDue(merchant, actor) to watch(clock) + 1440.
      Assert accountWith(merchant, actor). Retract at(find, site). Retract forSale(find). }
    Result "'{accountOwed(merchant, actor)} more within ten days,' says {merchant}, and {recipient} takes {find}.".
  }
  Action settle_account(actor: group, merchant: group, site: place)
    "Pay {merchant} the {accountOwed(merchant, actor)} coin you owe" {
    Requires able(actor) and at(actor, site) and able(merchant) and at(merchant, site)
      and accountWith(merchant, actor) and quantity(actor, gold) >= accountOwed(merchant, actor).
    Time 3 minutes.
    On success { Decrease quantity(actor, gold) by accountOwed(merchant, actor). Retract accountWith(merchant, actor).
      Retract refusesService(merchant, actor). }
    Result "{merchant} strikes the line through.".
  }
  Rule account_called when accountWith(?m, ?c) and watch(clock) >= accountDue(?m, ?c) and not refusesService(?m, ?c) {
    Assert refusesService(?m, ?c). }`;
const aims = `
  Query laden(a: group) means carries(a, ?x) and itemKind(?x, ?k) and valuable(?k) and worth(?k) >= 5.
  Objective owing_out when accountWith(mabel, party) and quantity(party, gold) < accountOwed(mabel, party)
    and not laden(party) until not accountWith(mabel, party) toward grave
    "{accountOwed(mabel, party)} coin owed for the plate. The old dead lie in the grave with what was theirs.".
  Objective owing_laden when accountWith(mabel, party) and quantity(party, gold) < accountOwed(mabel, party)
    and laden(party) until not accountWith(mabel, party) toward mabel
    "What you have found would fetch coin, and {mabel} is owed {accountOwed(mabel, party)} for the plate.".
  Objective owing_paid when accountWith(mabel, party) and quantity(party, gold) >= accountOwed(mabel, party)
    until not accountWith(mabel, party) toward mabel
    "You have the {accountOwed(mabel, party)} coin you owe {mabel} for the plate.".`;
const hythe = `
  Place hythe "Hythe" is settlement. Place green "the green" is room within hythe outdoors.
  Place shop "Mabel's shop" is room within hythe indoors. Place mouth "the grave's mouth" is room underground.
  Place grave "the grave" is room underground.
  Passage shop_door "the shop door" is door between green and shop.
  Passage track "the track" is path between green and mouth.
  Passage crack "the crack" is passage between mouth and grave.
  Person mabel "Mabel" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she.
    Sells plate for 100 coin from 1. Sells torch for 1 coin from 4. }
  Initially Assert buysValuables(mabel). Initially Set quantity(mabel, gold) to 500.
  Company party "You" of 1 at shop. Initially Set quantity(party, gold) to 62.
  Item idol is golden_idol at grave.
  ${account}
  Initially Set askedDown(mabel_plate_1) to 50.
  ${aims}
  Goal false.`;
const begun = () => Tiny.start(hythe, { horizon: ['services', 'inhabitants'],
  party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
const taken = async () => {
  const t = await begun(), row = t.journey.choices().find(c => /take_on_account/.test(c.command));
  expect(row?.label).toBe('Take plate mail on account of Mabel, 50 coin now');
  return t.perform(row!.command);
};
const purse = (t: Tiny) => t.journey.measure('quantity', 'party', 'gold');
const owes = (t: Tiny) => t.world.related('t__accountWith').length > 0;

describe('a dear thing taken on account', () => {
  it('goes along for half its price, and the page alone leads out for the rest, home with it and to the counter', async () => {
    const t = await taken(), h = new HonestPlayer(t.session), been: string[] = [];
    expect([purse(t), owes(t)]).toEqual([12, true]);
    for (let i = 0; i < 12 && owes(t); i++) { expect(await h.step()).toBe(true); been.push(t.where()!.slice(3)); }
    expect(been.filter((at, i) => at !== been[i - 1])).toEqual(['shop', 'green', 'mouth', 'grave', 'mouth', 'green', 'shop']);
    // The idol fetched two hundred, and fifty of it is paid.
    expect([purse(t), owes(t)]).toEqual([162, false]);
  }, 60000);
  it('shuts the counter once the day is past, and leaves the thing with whoever has it', async () => {
    const t = await taken(), buys = () => t.journey.choices().filter(c => c.command.startsWith('buy_item')).length;
    expect(buys()).toBeGreaterThan(0);
    for (let day = 0; day < 11; day++) { await t.play('Wait until dark', 'Wait until first light'); }
    expect([buys(), owes(t), t.world.related('refusesService').length]).toEqual([0, true, 1]);
    expect(t.journey.choices().some(c => /plate mail/.test(c.label))).toBe(true);
  }, 60000);
});
