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
});
