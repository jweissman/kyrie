import { describe, expect, it } from 'bun:test';
import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { HomeTown } from '../support/home-town';
import type { Tiny } from '../support/tiny';

// A row led for a bed, a healing or a sale is the act itself, with its price and its hours, done at one press (Served,
// OR-13283): of two blind players' thirty commands at home between one trip and the next, most had opened a talk, its
// Trade and a row in it. Whoever says "Talk to" is talked to still, and pays nothing for it (OR-9890).
const act = (t: Tiny, does: RegExp) => t.glance.acts.find(a => does.test(a.command ?? ''));
const coin = (t: Tiny) => t.screen.purse.coin;
describe('what the town does for a company, at one press', () => {
  it('is a bed at its price and until when, slept in as it is pressed', async () => {
    const t = await HomeTown.come(0.4);
    await t.play('^To the long house');
    const bed = act(t, /^take_lodging/)!;
    expect([bed.label, bed.note]).toEqual(['Take a bed by the fire · 1 coin', expect.stringMatching(/^until /)]);
    await t.perform(bed.command!);
    expect(t.screen.party.every(m => m.hp === m.maxHp)).toBe(true);
    expect(coin(t)).toBe(9);
  });
  it('is all that was found, to whoever here buys it, how many and for what', async () => {
    const t = await HomeTown.come(1);
    await t.play('^To the gate');
    const sale = act(t, /^sell/)!;
    expect(sale.label).toBe('Sell Osk the 2 things you found · 155 coin');
    expect(sale.aspects).toEqual(['payoff']);
    // And, on a second look at the row, what each is and brings.
    const { depths } = MenuTree.question(MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame), { kind: 'place', page: 0 })!.place!;
    expect(depths?.[sale.choice]).toMatchObject({ says: 'An aquamarine at 125 coin and a garnet at 30 coin.', more: 'beside' });
    await t.perform(sale.command!);
    expect(coin(t)).toBe(165);
  });
  it('is one thing by its name, where there is one', async () => {
    const t = await HomeTown.come(1, 'Initially Assert wontBuy(osk, ring).');
    await t.play('^To the gate');
    expect([act(t, /^sell/)?.label, act(t, /^sell/)?.note]).toEqual(['Sell an aquamarine to Osk', '125 coin']);
  });
  it('is a ration, to a company gone hungry, from whoever here sells them', async () => {
    const t = await HomeTown.come(1, 'Initially Assert sells(osk, rations).', 'Initially Assert hungry(party).',
      'Initially Set goodsPrice(osk, rations) to 2.', 'Initially Set quantity(osk, rations) to 5.',
      'Initially Set quantity(party, rations) to 0.');
    await t.play('^To the gate');
    const food = act(t, /^buy_goods/)!;
    expect([food.label, food.note]).toEqual(['Buy one ration from Osk · 2 coin', undefined]);
    await t.perform(food.command!);
    expect(coin(t)).toBe(8);
  });
  it('is a talk still, of whoever asks something of the company first', async () => {
    const t = await HomeTown.come(1, `Topic news with osk "Ask Osk for the news" when true once {
      Says "'None. And how was the road?' says Osk.". }
    Topic fair with osk "Say it was fair" answering news when true once { Says "'Good,' says Osk.". }`);
    await t.play('^To the gate', '^Ask Osk for the news', '^To the green', '^To the gate');
    expect(t.glance.acts.filter(a => a.subject === 't__osk').map(a => [a.choice, a.label]))
      .toEqual([['t__osk#talk', 'Talk to Osk']]);
  });
  // "Take her basket and go", on the first page of a life, before a word was had with whoever's basket it was
  // (28 December).
  it('is a talk still, of whoever has something for it that is owed for nothing done', async () => {
    const t = await HomeTown.come(1, 'Initially Assert wontBuy(osk, gem).', 'Initially Assert wontBuy(osk, ring).',
      `Topic basket with osk "Take his basket and go" when not paid(actor) once { Says "'Hey,' says Osk.".
        On discuss { Assert paid(actor). Increase quantity(actor, gold) by 2. } }`);
    await t.play('^To the gate');
    expect(t.glance.acts.filter(a => a.subject === 't__osk').map(a => a.label)).toEqual(['Talk to Osk']);
  });
});
