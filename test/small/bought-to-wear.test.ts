import { describe, expect, it } from 'bun:test';
import { QuestionAsked } from '../../src/frame/question-asked';
import { Tiny } from '../support/tiny';

// What is bought to be worn can be put on from the page of the place (OR-14048): "It goes into the pack, not yet worn
// or in hand", a ring of protection's sale had said, and a player who read every page of the place found no row for it.
const shop = `
  Place shop "the shop" is room.
  Place yard "the yard" is room outdoors.
  Passage door "the door" is passage between shop and yard.
  Person mabel "Mabel" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she.
    Sells ring_of_protection for 7 coin from 2. Sells lantern for 2 coin from 2. Sells banded for 9 coin from 1.
    Sells dagger for 1 coin from 2. }
  Company party "You" of 1 at shop.
  Goal false.`;
const start = async () => {
  const t = await Tiny.start(shop, { horizon: ['belongings', 'services'],
    party: [{ name: 'Wren', raceId: 'human', classId: 'warrior' }] });
  t.journey.coin(20);
  return t.look();
};
const label = 'Put on the ring of protection';
const rows = (t: Tiny) => QuestionAsked.drawn(t.session, { screen: t.screen, leaf: t.leaf }).question.place!.rows
  .map(r => r.label);
const worn = (t: Tiny) => t.screen.items.filter(i => i.equipped).map(i => i.kind);

const leading = (t: Tiny) => t.glance.acts.map(a => a.label);

describe('a ring bought', () => {
  it('leads the page of the place it was bought in, is among the rest of any other, and is worn by its row', async () => {
    const t = await start();
    await t.play('Buy › A lantern');
    expect(leading(t).filter(l => /^(Put on|Take .* in hand)/.test(l))).toEqual([]);
    await t.play('Buy › A ring of protection');
    expect([leading(t)[0], worn(t).includes('ring_of_protection')]).toEqual([label, false]);
    const { command } = t.glance.acts[0]!;
    await t.play('the yard');
    expect(leading(t)).not.toContain(label);
    expect([...rows(t), ...t.glance.offer!.rest.map(o => o.label)]).toContain(label);
    await t.perform(command!);
    expect(worn(t)).toContain('ring_of_protection');
    await t.play('the shop', 'Buy › Banded mail');
    expect(leading(t)[0]).toMatch(/^Put on banded mail in place of ring mail$/);
    await t.play('the yard');
    expect([...rows(t), ...t.glance.offer!.rest.map(o => o.label)].join()).not.toContain('Put on banded mail');
  });
});
// S4's mage had bought two, and was led to take each in hand in place of the other without end (OR-14248).
describe('two daggers bought', () => {
  it('are each led into the hand once', async () => {
    const t = await start(), arming = () => t.glance.acts.filter(a => /^Take .* in hand/.test(a.label));
    await t.play('Buy › A dagger', 'Buy › A dagger');
    const taken: string[] = [];
    for (let i = 0; i < 4 && arming().length; i++) {
      taken.push(arming()[0]!.command!);
      await t.perform(arming()[0]!.command!);
    }
    expect([taken.length, new Set(taken).size]).toEqual([2, 2]);
  });
});
