import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['belongings', 'services'], ...options });

// Where what the aim waits on someone keeping is sold in the town, the shop is the aim's way, and buying it its step,
// once nobody of the company carries any (M21's playability list, PL-28): at Newmeet the fevered child's mother, asked,
// said the herb-wife had nothing left, and nothing was gold, with herbs on Falkor's shelves a door off the
// market-place. The fever in miniature (data/goings-on/fever): a mother on the green, a herb-shop off it.
const fever = `
  Place hythe "Hythe" is settlement.
  Place green "the green at Hythe" is room within hythe outdoors.
  Place shop "the herb-shop" is room within hythe indoors.
  Passage shop_door "the herb-shop door" is door between green and shop.
  Company party "You" of 1 at green.
  Initially Set quantity(party, gold) to 10.
  Relation dosed(group).
  Person mother "Ebba" at green { Role "the child's mother". Peaceable. Pronouns she. Wants herbs. }
  Topic child with mother "Ask Ebba about the child" when not dosed(mother) once { Says "'Three days,' says Ebba.". }
  Person herbalist "Falkor" at shop { Role "a herbalist". Peaceable. Pronouns he. Sells herbs for 1 coin from 2. }
  Rule dosed_by when keeps(mother, ?i) and not dosed(mother) { Assert dosed(mother). }
  Objective fever when not dosed(mother) "A child on {green} has a fever; it needs herbs.".
  Goal false.`;

describe('the fever\'s gold, with herbs sold in the town', () => {
  it('goes to the shop, buys the herbs, and brings them to the mother', async () => {
    const t = await start(fever);
    t.follow('fever');
    expect(t.gold.map(a => a.label)).toContain('To the herb-shop');
    await t.play('To the herb-shop');
    const buys = () => t.gold.flatMap(a => [a.command ?? '', a.for ?? '']).filter(c => /^buy_item\(/.test(c));
    expect(buys().length).toBeGreaterThan(0);
    await t.perform(buys()[0]!);
    // Carried, it is not bought again: the way back to the mother is the step.
    expect(buys()).toEqual([]);
    expect(t.gold.map(a => a.label)).toContain('To the green at Hythe');
  });
  // And what the company itself is to have in hand: sent to buy a rope for the shaft in the Dowager's back, a led
  // company stood in the ropewalker's own walk and was told that nothing there bore on its aim (OR-13210).
  it('goes to the shop for what the company is to have in hand, and buys it', async () => {
    const t = (await start(fever.replace('Goal false.', `Objective herbs_had when true until holding(party, herbs)
  toward herbalist "Buy herbs of Falkor.". Goal false.`))).follow('herbs_had');
    expect(t.gold.map(a => a.label)).toEqual(['To the herb-shop']);
    await t.play('To the herb-shop');
    const buys = t.gold.flatMap(a => [a.command ?? '', a.for ?? '']).filter(c => /^buy_item\(/.test(c));
    expect(buys.length).toBeGreaterThan(0);
    await t.perform(buys[0]!);
    expect(t.campaign.world.test({ kind: 'call', name: 'holding', args: ['party', 'herbs'] })).toBe(true);
  });
  // He took a mage's coin in the spring, and by noon it was a leaf: he sells this company nothing till he is brought
  // round, and a mage sent for herbs had been led in and out of his shop, and nothing said of it (OR-12491).
  it('brings a seller round first who will not deal with the company', async () => {
    const t = await start(fever.replace('Goal false.', `Initially Assert refusesService(herbalist, party).
  Initially Assert soured(herbalist, party). Goal false.`), { horizon: ['belongings', 'services', 'roles'] });
    t.follow('fever');
    await t.play('To the herb-shop');
    const steps = () => t.gold.flatMap(a => [a.command ?? '', a.for ?? '']).filter(Boolean);
    expect(steps().some(c => /^(pay_last|carry_water)\(/.test(c))).toBe(true);
    await t.play('three coin for the last one');
    expect(steps().some(c => /^buy_item\(/.test(c))).toBe(true);
  });
  // Another shop sells them dearer, and there is other work: with one coin each shop had been led to once, and then the
  // green said that nothing that would further the aim could be done there, and no page said herbs, or the price
  // (OR-12552).
  const town = (coin: number, more = '') => fever.replace('gold) to 10', `gold) to ${coin}`).replace('for 1 coin from', 'for 2 coin from')
    .replace('Goal false.', `Place store "the store" is room within hythe indoors.
  Place mill "the mill" is room within hythe indoors.
  Passage store_door "the store door" is door between green and store.
  Passage mill_door "the mill door" is door between green and mill.
  Person storeman "Garret" at store { Role "a storeman". Peaceable. Pronouns he. Sells herbs for 3 coin from 2. }
  Relation milled(group). Objective grist when not milled(party) toward mill "Go up to {mill}.".
  Place fell "the hills" is room outdoors.
  Passage hill_path "the hill path" is path between green and fell taking 20 minutes.
  Thing bed "the herb bed" at fell is scenery { State thick "Herbs grow thick under the rocks.". }
  Initially Assert grows(bed). Item sprig "some healing herbs" is herbs in bed. Initially Assert crop(sprig, bed).
  Item spray "more healing herbs" is herbs in bed. Initially Assert crop(spray, bed). ${more}
  Goal false.`);
  const horizon = ['belongings', 'services', 'growing'];
  const page = (t: Tiny) => [t.gold.map(a => a.label), t.glance.continuance?.said];
  it('says what is wanted, who sells it and the price, once the purse is too short for any', async () => {
    const t = (await start(town(1), { horizon })).follow('fever'), read = [page(t)];
    for (const s of ['shop_door,t__shop', 'shop_door,t__green', 'store_door,t__store', 'store_door,t__green']) {
      await t.perform(`go(t__${s})`);
      read.push(page(t));
    }
    const dear = [['Resolve to go up to the mill'], 'Your aim wants healing herbs, which Falkor, a herbalist, sells at 2 coin: '
      + 'more than the company has. There is other work in hand meanwhile.'];
    expect(read).toEqual([[['To the herb-shop'], undefined], [['To the green at Hythe'], undefined],
      [['To the store'], undefined], dear, dear]);
    // With the coin for them, the shop is the way again, and buying them the step.
    t.journey.coin(2); t.look();
    expect(page(t)).toEqual([['To the herb-shop'], undefined]);
    await t.play('To the herb-shop');
    // The herbs themselves, at one press, and not a talk with whoever sells them (OR-12946).
    expect(t.gold[0]?.command).toMatch(/^buy_item\(/);
  });
  it('says so of the shop itself, where there is no coin at all, and leads to neither', async () => {
    const t = (await start(town(0), { horizon })).follow('fever');
    expect(page(t)).toEqual([['Resolve to go up to the mill'], 'Your aim wants healing herbs, sold at the herb-shop, and the '
      + 'company has no coin for it. There is other work in hand meanwhile.']);
  });
  it('leads first to where they grow, once the company has been told, or has been there', async () => {
    const word = `Entity word: fact "Herbs grow in the hills". Initially Assert leadsTo(word, fell).
  Initially Assert established(word). Initially Assert knows(party, word).`;
    const told = (await start(town(1, word), { horizon })).follow('fever');
    const seen = await start(town(1), { horizon });
    for (const s of ['fell', 'green']) { await seen.perform(`go(t__hill_path,t__${s})`); }
    for (const t of [told, seen.follow('fever')]) {
      expect(page(t)).toEqual([['To the hills'], undefined]);
      await t.play('To the hills');
      expect(t.gold[0]?.for).toMatch(/^gather\(/);
      await t.perform(t.gold[0]!.for!);
      // One in hand, no more are gathered: they are brought to her.
      expect(t.gold.map(a => a.label)).toEqual(['To the green at Hythe']);
    }
  });
});
