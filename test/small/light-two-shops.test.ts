import { describe, expect, it } from 'bun:test';
import { Pursuit } from '../../src/session/pursuit';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// An aim whose way goes into the dark, nothing to see by, and two shops in the town that sell a light (OR-12551).
// s7's cleric, no light and no coin, was led out of the ship-store to the shop for one, and out of the shop to the
// ship-store, by turns, nine presses at a time: from each the other was where a light is sold, neither was asked, and
// nothing on the page said that a light was what was sought.
const candles = 'Sells candle for 2 coin from 9.';
const town = (coin: number, more: string, nell = candles) => `
  Place town "Lowmouth" is settlement.
  Place green "the landing" is room within town outdoors.
  Place shop "the chandler's" is room within town indoors.
  Place store "the ship-store" is room within town indoors.
  Place mine "the old workings" is site.
  Place mouth "the mouth" is room within mine outdoors.
  Place adit "the adit" is room within mine underground.
  Passage shop_door "the chandler's door" is door between green and shop.
  Passage store_door "the store door" is door between green and store.
  Passage track "the track" is path between green and mouth.
  Passage timber "the timbers" is passage between mouth and adit.
  Initially Assert unlit(adit).
  Person nell "Nell" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she. ${nell} }
  Person mik "Mik" at store { Role "a storekeeper". Ancestry human. Peaceable. Pronouns he. Sells torch for 3 coin from 9. }
  Person hob "Hob" at adit { Role "a miner". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at green. Initially Set quantity(party, gold) to ${coin}.
  Relation told(group).
  Topic news with hob "Ask Hob what he saw" when true { Says "'Dark,' says Hob.". On discuss { Assert told(party). } }
  Topic wages with mik "Ask Mik for an hour's work" when true once { Says "Mik pays two coin for it.".
    On discuss { Increase quantity(party, gold) by 2. } }
  Objective lift when not told(party) toward hob "Ask Hob what he saw down there.".
  ${more} Goal false.`;
const dark = 'Your aim\'s way goes into the dark, and you have nothing to see by';
const dear = `${dark}: Nell, a chandler, sells a candle at 2 coin, more than the company has.`;

class Shops {
  // Been in the workings and out again to the green, the aim taken up, with so much coin in the purse.
  static async home(coin: number, more = '', packages: string[] = [], nell = candles): Promise<Tiny> {
    const t = await Tiny.start(town(coin, more, nell), { horizon: ['services', 'exploring', ...packages],
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', outfit: 'own' }] });
    for (const way of ['track,t__mouth', 'timber,t__adit', 'timber,t__mouth', 'track,t__green']) {
      // The page is asked for once, at home: drawn at each step and again with the aim let go, it was most of the time.
      await Played.leg(t.session, `go(t__${way})`);
      Pursuit.follow(t.campaign);
    }
    t.follow('lift');
    return t;
  }
  // The gold followed until there is none, as many presses as that is, or these: each row's words.
  static async led(t: Tiny, most = 9): Promise<string[]> {
    const rows: string[] = [];
    for (let [gold] = t.gold; gold && rows.length < most; [gold] = t.gold) {
      rows.push(gold.label);
      await t.perform(gold.for ?? gold.command!);
    }
    return rows;
  }
}
describe('a light sought in a town of two shops', () => {
  it('is asked for in the first come to, and carried into the dark', async () => {
    const t = await Shops.home(2);
    expect(t.glance.need).toEqual(['No light']);
    expect((await Shops.led(t, 5)).slice(0, 4))
      .toEqual(['To the chandler\'s, for a light', 'Buy a candle from Nell · 2 coin', 'To the landing', 'To the mouth']);
    expect(t.where('party')).toBe('t__adit');
  });
  // A warrior with two hundred coin was led to one torch before each trip, an hour's light, and turned home for want of
  // another with nothing found (OR-13802). A lamp's oil burns six.
  it('is a lantern and its oil where the two are a small part of the purse, and then oil alone', async () => {
    const lamps = `${candles} Sells lantern for 7 coin from 2. Sells lamp_oil for 1 coin from 6.`;
    const t = await Shops.home(32, '', [], lamps);
    expect((await Shops.led(t, 4)).slice(1)).toEqual(['Buy a lantern from Nell · 7 coin',
      'Buy a flask of lamp oil from Nell · 1 coin', 'To the landing']);
    // With less it is the candle; and so at a counter that has the lantern and no oil.
    for (const [coin, nell] of [[31, lamps], [200, `${candles} Sells lantern for 7 coin from 2.`]] as const) {
      expect((await Shops.led(await Shops.home(coin, '', [], nell), 2))[1]).toBe('Buy a candle from Nell · 2 coin');
    }
    const lit = await Shops.home(9, 'Item lamp is lantern at green.', [], lamps);
    await lit.play('lantern: Take');
    expect((await Shops.led(lit, 2))[1]).toBe('Buy a flask of lamp oil from Nell · 1 coin');
  });
  it('is asked after once in each where the first wants too much, and then the price is said', async () => {
    const t = await Shops.home(1);
    expect(await Shops.led(t)).toEqual(['To the chandler\'s, for a light', 'To the ship-store, for a light']);
    expect(t.glance.need).toContain(dear);
    // Nor led to again from the green, nor from the other shop, until there is the coin.
    for (const way of ['store_door,t__green', 'shop_door,t__shop', 'shop_door,t__green', 'store_door,t__store']) {
      await t.perform(`go(t__${way})`);
      expect([t.gold, t.glance.need?.includes(dear)]).toEqual([[], true]);
    }
    await t.play('^Ask Mik for an hour');
    expect(t.gold.map(a => a.label)).toEqual(['Buy a torch from Mik · 3 coin']);
  });
  it('is not gone for with an empty purse, and other work is taken up until there is coin', async () => {
    const more = `Place chapel "the chapel" is room within town indoors.
      Passage porch "the porch" is door between green and chapel.
      Objective pray when not been(party, chapel) toward chapel "See {chapel}.".`;
    expect((await Shops.home(0)).glance.need).toEqual([`${dark}, nor the coin for a light.`]);
    const t = await Shops.home(0, more);
    expect(t.gold.map(a => a.label)).toEqual(['Resolve to see the chapel']);
    t.follow('pray');
    await t.play('>t__store', '^Ask Mik for an hour');
    // Not enough for his torch, but for a candle: the workings are offered again.
    expect(t.gold.map(a => a.label)).toEqual(['Resolve to ask Hob what he saw down there']);
    expect(t.glance.need?.join(' ')).toContain('the old workings can be tried again');
  });
  // One who could cast Light had been told that he had nothing to see by, in the sun over the old workings, and sent to
  // town for a candle (OR-12987): the way in is led, and the light is cast there.
  it('is not sought with a spell of light ready', async () => {
    const t = await Shops.home(2, '', ['care']);
    expect(t.gold.map(a => a.label)).toEqual(['To the chandler\'s, for a light']);
    const c = t.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    const member = t.world.relatedTo('memberOf', 'party')[0]!.args[0]!;
    c.commit(c.world.apply([{ kind: 'assert', call: { kind: 'call', name: 'canCast', args: [member, 'conjure_light'] } }]));
    t.look();
    expect([t.gold.map(a => a.label), t.glance.need]).toEqual([['To the mouth'], undefined]);
  });
  // Under the ground, somewhere lit: the way out to the open is dark, and no errand in the town wants a light for it.
  it('is not sought for the way out of the dark', async () => {
    const t = await Shops.home(0, `Place vault "the lit vault" is room within mine underground.
      Passage arch "the arch" is passage between adit and vault.
      Relation settled(group). Objective pay when not settled(party) toward nell "Settle with {nell}.".`);
    for (const way of ['shop_door,t__shop', 'shop_door,t__green', 'track,t__mouth', 'timber,t__adit', 'arch,t__vault']) {
      await t.perform(`go(t__${way})`);
    }
    t.follow('pay');
    expect(t.gold.map(a => a.label)).toEqual(['To the adit']);
    t.follow('lift');
    expect([t.gold, t.glance.need]).toEqual([[], ['No light', dear]]);
  });
  // The quickest way to the farm is through the workings; there is a lane to it over the ground.
  it('is not sought where there is a way round the dark', async () => {
    const t = await Shops.home(0, `Place farm "the farm" is room outdoors.
      Passage crawl "the crawl" is passage between adit and farm.
      Passage lane "the lane" is path between green and farm taking 40 minutes.
      Objective heifer when not been(party, farm) toward farm "Go out to {farm}.".`);
    t.follow('heifer');
    expect([t.glance.need, t.gold.map(a => a.label)]).toEqual([undefined, ['To the farm']]);
  });
});
