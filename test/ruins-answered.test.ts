import { describe, expect, it } from 'bun:test';
import { KyrTemplates } from '../src/world/kyr-template';
import { RegionHomecoming } from '../src/world/region-homecoming';
import { OffersAimed } from './support/offers-aimed';
import { Tiny } from './support/tiny';

// What a finished undertaking leaves is answered by somebody (OR-11793; DR-467). A ruin's aim is to go and see, over
// in its far room, and nobody had heard what was found there: s8's warrior went twenty-seven pages with nothing held
// after one tower, and kite's four lives thirteen to thirty after two others. And it is answered by what was done
// (OR-12078; DR-471): what lived there dead, or left be, or never met; its treasure in hand, or not; and of the dead
// one thing more is asked, which may be refused, and is remembered as it was answered.
const values = { w: 'w1', fetched: 'after w1_fetched ', smoked: 'after w1_smelt ', far: 'top', hearer: 'keeper', hears: 'able(keeper) and not travelsWith(keeper, party)', keeper: 'keeper', keeperat: 't_green', town: 't', rich: 'moonstone', richname: 'a moonstone',
  price: '30', wanted: 'yes', treasure: 'gem', lies: 'top', kept: 'gem', hearerat: 't_green', next: 'w2', nextwhere: 'the north fells', n: '1',
  open: 'not been(party, w2)', dweller: 'hounds', seen: 'den',
  lair: 'den', comers: 'panthers', told: 'The panthers', thanks: '40',
  known: 'If not been(party, w2) { Assert knows(actor, w2_named). Assert knows(actor, w2_found). }' };
const kyr = ['told', 'next'].flatMap(of => KyrTemplates.fill(KyrTemplates.met(RegionHomecoming.template, of, values),
  values)).join('\n');
const tower = `
  Place region "the fells" is region.
  Place town "Hythe" is settlement within region.
  Place t_green "the green" is room within town outdoors.
  Place elsewhere "somewhere else" is room.
  Place w1_site "Light Tower" is site within region. Place w1 "Light Tower" is room within w1_site outdoors.
  Place w2 "the Long Barrow" is site within region.
  Place foot "the foot of the tower" is room within w1_site outdoors.
  Place den "the guard-floor" is room within w1_site.
  Place top "the ring-room" is room within w1_site.
  Passage in "the door" is path between foot and den.
  Passage up "the stair" is stair between foot and top.
  Passage road "the track" is path between t_green and foot.
  Person keeper "Orsik" at t_green { Role "the innkeeper". Ancestry human. Peaceable. }
  Person hounds "the hounds" at den { Role "hounds". Peaceable. }
  Person panthers "the panthers" at elsewhere { Role "panthers". Peaceable. }
  Item gem "a moonstone" is moonstone at top.
  Entity w1_named: fact "Light Tower". Entity w2_named: fact "the Long Barrow". Entity w2_found: fact "where it lies".
  Relation w1_smoked(). Initially Assert hearsTalk(keeper, town, inn_talk).
  Initially Assert established(w1_named).
  Initially Assert knows(party, w1_named).
  Objective w1_sought when knows(party, w1_named) and not been(party, top) toward top "Climb {w1}.".
  Objective w2_sought when knows(party, w2_named) and not been(party, w2) toward w2 "Go to {w2}.".
  Action pay "Pay for the moonstone" at t_green { Requires carries(actor, gem). On success { Assert realized(gem). } }
  Action fell "Fell the hounds" at den { On success { Slay hounds. } Result "They lie still.". }
  Action years "Let the weeks go by" at t_green { On success { Assert at(panthers, den). } Result "They pass.". }
  Company party "You" of 1 at foot.
${kyr}
  Goal false.`;
const aims = (t: Tiny) => (t.screen.aims ?? []).map(a => a.id.replace('t__', ''));
const go = (way: string, from: string, to: string) => `go(party,t__${way},t__${from},t__${to})`;
// Up to the ring-room, by the guard-floor where something is done there, and home again.
const down = [go('up', 'top', 'foot'), go('road', 'foot', 't_green')];
const been = async (t: Tiny, den?: string[]) => {
  for (const act of [...den ? [go('in', 'foot', 'den'), ...den, go('in', 'den', 'foot')] : [], go('up', 'foot', 'top'),
    ...down]) { await t.perform(act); }
};
const fell = 't__fell(party,t__den)', word = 'Tell Orsik you have ';
const told = (t: Tiny) => ['been through Light Tower', 'dealt with the hounds'].map(w => t.journey.offers(word + w));
const left = 'Tell Orsik you left the hounds be', done = 'Say you are done with the place';
const purse = (t: Tiny) => t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
const start = (more = '') => Tiny.start(tower.replace('  Goal false.', `  ${more}\n  Goal false.`), { horizon: ['belongings', 'bonds'] });
const said = (t: Tiny) => JSON.stringify(t.leaf);
describe('the end of a ruin', () => {
  it('is brought home to who told of it, who would pay for its treasure and knows of the next', async () => {
    const t = await start();
    expect(aims(t)).toEqual(['w1_sought']);
    await been(t);
    expect([aims(t), told(t), t.journey.offers(left)]).toEqual([['w1_word'], [true, false], false]);
    await t.play(`${word}been through Light Tower`);
    expect(aims(t)).toEqual(['w2_sought', 'w1_fetch']);
    expect(t.campaign.world.number({ kind: 'call', name: 'pays', args: ['t__keeper', 'moonstone'] })).toBe(30);
  });
  // Come away with the rest of it unseen, nobody at home had known the company was ever there (OR-12185: kite's debtor,
  // back from Winebridge with its strongroom shut).
  it('is seen on a company that came away short of it, once, and not on one that saw it all', async () => {
    const t = await start(), short = '‘You have been to Light Tower, by your boots,’ says Orsik. ‘Well?’';
    await t.perform(down[1]!);
    expect(said(t)).toContain(short);
    await t.perform(go('road', 't_green', 'foot')); await t.perform(down[1]!);
    expect(said(t)).not.toContain(short);
    const all = await start();
    await been(all);
    expect([said(all).includes(short), all.journey.offers('Tell Orsik of Light Tower')]).toEqual([false, false]);
  });
  it('is answered by what still lives there, met and left be', async () => {
    const t = await start();
    await been(t, []);
    expect([told(t), t.journey.offers(left)]).toEqual([[false, false], true]);
    await t.play(left);
    expect(aims(t)).toEqual(['w2_sought', 'w1_fetch']);
  });
  it('puts a price on what was never met there, to be earned or left', async () => {
    const t = await start();
    await been(t);
    await t.play(`${word}been through Light Tower`);
    expect(aims(t)).toEqual(['w2_sought', 'w1_fetch']);
    await t.play('Say you will deal with the hounds');
    expect(aims(t)).toContain('w1_hunting');
    for (const act of [go('road', 't_green', 'foot'), go('in', 'foot', 'den'), fell]) { await t.perform(act); }
    expect(aims(t)).toContain('w1_hunt_over');
    for (const act of [go('in', 'den', 'foot'), go('road', 'foot', 't_green')]) { await t.perform(act); }
    const coin = purse(t);
    await t.play(`${word}dealt with the hounds`);
    expect(purse(t) - coin).toBe(40);
  });
  it('is answered by its treasure in hand, for which a price is said', async () => {
    const t = await start();
    await t.perform(go('up', 'foot', 'top'));
    await t.play('^Take$');
    for (const act of down) { await t.perform(act); }
    await t.play('Show Orsik a moonstone');
    expect(t.campaign.world.number({ kind: 'call', name: 'pays', args: ['t__keeper', 'moonstone'] })).toBe(30);
  });
  // "Bring it, and I'll give you 500 coin", said a creditor owed fifty, and the gold led to another ruin (OR-12187).
  it('is followed on into its treasure, left there, where a price is offered for it', async () => {
    const t = await start(), followed = () => t.screen.aims?.find(a => a.followed)?.text;
    await been(t);
    t.follow('w1_word');
    await t.play(`${word}been through Light Tower`);
    const lit = t.leaf.glance?.acts.find(a => a.continues);
    expect([followed(), lit?.label]).toEqual(['Fetch a moonstone out of Light Tower: 30 coin.', 'To the foot of the tower']);
    for (const act of [go('road', 't_green', 'foot'), go('up', 'foot', 'top')]) { await t.perform(act); }
    await t.play('^Take$');
    expect(followed()).toBe('Sell Orsik a moonstone: 30 coin.');
    for (const act of down) { await t.perform(act); }
    await t.play('Pay for the moonstone');
    expect(aims(t)).not.toContain('w1_fetched');
  });
  it('asks one thing more of whoever killed what lived there: done, it is paid, and nothing moves in', async () => {
    const t = await start();
    await been(t, [fell]);
    expect([told(t), t.journey.offers(left)]).toEqual([[false, true], false]);
    await t.play(`${word}dealt with the hounds`, 'Say you will smoke it out');
    expect(aims(t)).toContain('w1_smoking');
    for (const act of [go('road', 't_green', 'foot'), go('in', 'foot', 'den'), 't__w1_smoke(party,t__den)',
      go('in', 'den', 'foot'), go('road', 'foot', 't_green')]) { await t.perform(act); }
    expect(aims(t)).toContain('w1_smelt');
    const coin = purse(t);
    await t.play('Tell Orsik the guard-floor is smoked out');
    expect(purse(t) - coin).toBe(10);
  });
  // Only the reply to its one thing more had answered the ruin's word, so that no act on the page was the aim's, and a
  // warrior and a thief of kite's were told for fifty moves that nothing at the taproom bore on it (OR-13073).
  it('is answered by that word itself, before the one thing more is replied to', async () => {
    const t = await start();
    await been(t, [fell]);
    t.follow('w1_word');
    expect(t.gold.map(a => a.label)).toEqual(['Talk to Orsik']);
    await t.play(`${word}dealt with the hounds`);
    expect(aims(t)).not.toContain('w1_word');
  });
  it('may be left at that, and whoever asked remembers it when something has moved in', async () => {
    const t = await start();
    await been(t, [fell]);
    await t.play(`${word}dealt with the hounds`, done);
    expect(aims(t)).toEqual(['w2_sought', 'w1_fetch']);
    await t.perform('t__years(party,t__t_green)');
    expect(t.leaf.exchange?.lines.map(l => l.text).join(' ')).toContain('You were done with the place');
  });
});
describe('a country drawn', () => {
  const s8 = OffersAimed.region('s8'), at = new Map(s8.initial.flatMap(c => c.kind === 'assert' && c.call.name === 'at'
    ? [[c.call.args[0]!, c.call.args[1]!]] : []));
  const those = (of: RegExp) => (s8.objectives ?? []).filter(o => of.test(o.id));
  it('has every ruin with an aim of its own answered in the nearest town', () => {
    const ruins = (of: RegExp) => those(of).map(o => o.id.split('_')[0]!).sort(), sought = ruins(/^w\d+_sought$/);
    expect(sought.length).toBeGreaterThan(4);
    expect(ruins(/^w\d+_word$/)).toEqual(sought);
  });
  // The words of an aim and its gold name one place (OR-12187, OR-12372): whoever is told is gone to in the room they
  // keep, where the green had been the end of it ("You know of Falkor, and of no way there from here"); and what is
  // fetched or fought, never yet seen, by the room of the ruin it stands in ("You know of a royal crown, and of no way
  // there from here", in the shop where five hundred coin had just been offered for it: kite's debtor, page 37).
  it('leads to whoever hears of it in their own room, and to what they ask for in the ruin', () => {
    const astray = (of: RegExp) => those(of).filter(o => at.get(o.toward![0]!) !== o.route).map(o => o.id);
    expect(those(/^[we]\d+_(fetch|hunting)$/).length).toBeGreaterThan(9);
    expect(astray(/^[we]\d+_(word|hunt_over|smelt|fetched|purse|fetch|hunting)$/)).toEqual([]);
    // Who moves in is nowhere till they come.
    expect(those(/^[we]\d+_rid$/).filter(o => !o.route?.startsWith(`${o.id.split('_')[0]!}_`)).map(o => o.id)).toEqual([]);
  });
  // Whoever offers coin for a thing has an aim that says so, which the page can offer (OR-12187): the ruin's treasure,
  // the works to be cleared again, a goat to be brought home and a lantern to be fetched had been asked for in talk
  // alone. Not an offer: a hire paid in advance, a trouble met and ended on the road, coins picked up, and the purse
  // the head of whoever was behind the footpads gives to be let alone, which nobody promised (OR-12576).
  it('has an aim for whatever anybody would pay for', () => {
    const paid = /_rivals_advance$|^wm\d+_\w+_thanks$|_coins_counted$|^wr\d+r_lost$/;
    expect(OffersAimed.without(s8).filter(id => !paid.test(id))).toEqual([]);
  });
});
