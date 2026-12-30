import { describe, expect, it } from 'bun:test';
import { FourWhys } from '../../src/presentation/four-why';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Played } from '../support/played';
import { Sent } from '../support/sent';
import { Tiny } from '../support/tiny';

// The dark on an aim's way with nothing to see by, and who sells a light: one record of the runtime's (Recourses,
// OR-8751, OR-590, OR-12551), read by the marks of the rows, the gold, what is said where nobody would sell one, the
// reasons and the client. The page had looked for the sellers in one place and for the way out of the dark in another.
const row = `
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
  Person nell "Nell" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she. Sells candle for 2 coin from 9.
    Sells torch for 3 coin from 9. }
  Person mik "Mik" at store { Role "a storekeeper". Ancestry human. Peaceable. Pronouns he. Sells torch for 3 coin from 9. }
  Person hob "Hob" at adit { Role "a miner". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at green. Initially Set quantity(party, gold) to 3.
  Relation told(group). Relation rung(place).
  Topic news with hob "Ask Hob what he saw" when true { Says "'Dark,' says Hob.". On discuss { Assert told(party). } }
  Action ring(actor: group) "Ring the landing's bell" { Requires able(actor) and at(actor, green).
    On success { Assert rung(green). } }
  Objective see when not told(party) toward hob "Ask Hob what he saw down there.".
  Goal false.`;
const light = (t: Tiny) => t.glance.recourses?.find(r => r.by === 'dark');
const gold = (t: Tiny) => t.gold.map(a => PlayerFrame.of(t.campaign).row(a.for ?? a.command ?? a.choice)?.action.id);
const begun = async (...ways: string[]) => {
  const t = await Tiny.start(row, { horizon: ['services', 'exploring'],
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', outfit: 'own' }] });
  for (const way of ways) { await Played.leg(t.session, `go(t__${way})`); }
  return t.follow('see');
};
const back = ['track,t__mouth', 'timber,t__adit', 'timber,t__mouth', 'track,t__green'];
describe('the dark on an aim\'s way, with nothing to see by', () => {
  it('is one record, with who sells a light and the act it is had by: the gold, the reasons, the client', async () => {
    const t = await begun(...back), at = light(t)!, way = 'go(party,t__shop_door,t__green,t__shop)';
    const nell = { who: 't__nell', at: 't__shop', near: true };
    expect(at).toMatchObject({ of: 't__see', by: 'dark', what: 't__adit', why: 'ahead', hand: { ...nell, act: way } });
    expect(at.others!.map(h => h.who)).toEqual(['t__mik']);
    expect(gold(t)).toEqual([way]);
    expect(FourWhys.lines(t.glance.why!)[0]).toBe(`> the aim's dark t__adit [ahead] ask t__nell, at t__shop: ${way}`);
    expect((await Sent.glance(t.session)).recourses).toEqual([at]);
    // Beside her, she is asked, and nobody else is gone to.
    await t.perform('go(t__shop_door,t__shop)');
    const asked = light(t)!, [buys] = t.gold;
    expect(asked).toMatchObject({ why: 'ahead', hand: nell });
    expect(asked.others).toBeUndefined();
    expect(gold(t)).toEqual([asked.hand!.act]);
    expect(asked.hand!.act).toStartWith('buy_item(');
    await t.perform(buys!.command!);
    expect(light(t)).toBeUndefined();
  }, 60000);
  it('stands as it was after a change it does not turn on, and is made again for one that it does', async () => {
    const t = await begun(...back), was = light(t)!;
    await t.perform('t__ring');
    expect(light(t)).toBe(was);
    // Nobody is asked with no coin at all; and once a price is known, it is said.
    t.journey.coin(0);
    expect(light(t.look())).toEqual({ of: 't__see', by: 'dark', what: 't__adit', why: 'dear' } as typeof was);
    t.journey.coin(1);
    await t.perform('go(t__shop_door,t__shop)');
    expect(light(t)!.hand!.who).toBe('t__mik');
    await t.perform('go(t__shop_door,t__green)');
    await t.perform('go(t__store_door,t__store)');
    expect(light(t)).toEqual({ of: 't__see', by: 'dark', what: 't__adit', why: 'dear',
      asks: { seller: 't__nell', kind: 'candle', price: 2 } } as typeof was);
    expect(gold(t)).toEqual([]);
    expect(t.glance.need).toContain('Your aim\'s way goes into the dark, and you have nothing to see by: '
      + 'Nell, a chandler, sells a candle at 2 coin, more than the company has.');
  }, 60000);
  it('is the way out of it, where the company stands in it', async () => {
    const t = await begun(...back.slice(0, 2));
    expect(light(t)).toEqual({ of: 't__see', by: 'dark', what: 't__adit', why: 'within',
      act: 'go(party,t__timber,t__adit,t__mouth)' });
    expect(FourWhys.lines(t.glance.why!)).toContain(
      '> the aim\'s dark t__adit [within] met by go(party,t__timber,t__adit,t__mouth)');
  }, 60000);
});
