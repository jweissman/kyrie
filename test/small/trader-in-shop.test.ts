import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// The trader in their own shop is one of its four (OR-7260; the blind cold play of 2 December, the careful reader at
// 1280x800 in a1: wounded, gone to Aldred's herb-shop to heal, its four were the aim and three ways, nobody in the shop
// and no wares, and Aldred was found only three pages deep, Something else… twice and Others here). Its cheapest
// rung: a shop with three ways out and its seller in it. The ways lead for being unvisited; the seller, with no reason
// the offer counts (wares are never a talk's reason: Affordances.opened), falls to the rest.
// Held failing until it is fixed: it passes the day the seller stands among the four, and then is made plain `it`.
const shop = `
  Place shop "the herb-shop" is room at 1, 1.
  Place inn "the taproom" is room at 2, 1.
  Place shrine "the shrine" is room at 1, 2.
  Place landing "the landing" is room at 0, 1.
  Passage d1 "the door" is door between shop and inn.
  Passage d2 "the lane" is door between shop and shrine.
  Passage d3 "the way out" is door between shop and landing.
  Person aldred "Aldred" at shop { Role "a herbalist". Ancestry human. Peaceable. Pronouns he. Sells torch for 1 coin from 6. }
  Company party "You" of 1 at shop.
  Goal false.`;

describe('a trader in their own shop', () => {
  it('is among the shop\'s four', async () => {
    const t = await Tiny.start(shop, { horizon: ['belongings', 'services'] });
    const four = t.glance.offer!.primary.map(o => o.command ?? o.choice);
    expect(four.some(c => /aldred/.test(c))).toBe(true);
  });
  // Come back to after a word with them (the reference game's loop, two traders come back to): led while they have a
  // ware the company can pay for and does not carry, their row saying it; not, with nothing for it now.
  const back = (wares: string) => `
    Place shop "the herb-shop" is room at 1, 1.
    Place lane "the lane" is room at 0, 1.
    Passage d1 "the door" is door between shop and lane.
    Person aldred "Aldred" at shop { Role "a herbalist". Ancestry human. Peaceable. Pronouns he. ${wares} }
    Company party "You" of 1 at shop.
    Initially Set quantity(party, gold) to 10.
    Goal false.`;
  const again = async (wares: string) => {
    const t = await Tiny.start(back(wares), { horizon: ['belongings', 'services'] });
    await t.perform('talk_to(t__aldred)');
    await t.play('>lane', '>shop');
    const row = t.glance.offer!.primary.find(o => /aldred/.test(o.command ?? o.choice));
    return row && { ...row, note: t.glance.acts.find(a => a.choice === row.choice)?.note };
  };
  it('is led again on a return while they have a ware the company can pay for, and says it', async () => {
    const row = await again('Sells torch for 1 coin from 6. Sells lantern for 5 coin from 1.');
    expect(row).toBeDefined();
    expect(row!.whys).toContain('keeper');
    expect(row!.note).toMatch(/^sells a lantern/);
  });
  it('is not led again on a return with nothing for the company now (a torch carried, a rope beyond the purse)', async () => {
    expect(await again('Sells torch for 1 coin from 6. Sells rope for 900 coin from 1.')).toBeUndefined();
  });
});
