import { describe, expect, it } from 'bun:test';
import { DebtShapes } from '../../src/world/debt-shapes';
import { Origins } from '../../src/world/origins';
import { Tiny } from '../support/tiny';

// The debt's aims go on over every old place the innkeeper told of (M21's PL-27): at Marsh Howe, searched and left
// still short, the aim had still named it, nothing was gold, and Palusporta, told of with the others, was never led.
// Now: the nearest; been to and come back to the shop, the next; been to and left, the last (the author's Kyr, in
// data/origins/debt/chain.kyrt).
const chain = (near: Record<string, unknown>) =>
  (Origins as unknown as { chain(near: Record<string, unknown>): string }).chain(near);

describe('the debt\'s chain', () => {
  it('goes on to the last old place, once the next is been to and left', () => {
    const kyr = chain({ near: 1, further: 1, furthest: 1 });
    const told = 'and knows(party, told) and';
    expect(kyr).toContain(`${told} nearSpent(party) and not furtherSpent(party) until owed(loan) <= 0 toward further`);
    expect(kyr).toContain('Rule further_spent when nearSpent(party) and been(party, further) and not within(party, further)');
    expect(kyr).toContain(`${told} furtherSpent(party) until owed(loan) <= 0 toward furthest`);
  });
  it('stops where fewer were told of', () => {
    expect(chain({ near: 1, further: 1 })).not.toContain('furtherSpent');
    expect(chain({ near: 1 })).not.toContain('nearSpent');
    expect(chain({})).toBe('');
  });
});

// Work taken for the debt: a load carried to another town's merchant, and the purse carried home. Its aim stood in the
// company's first talk with nothing gold ("Nothing here bears on your aim now"): the merchant never met, no way to them
// was known; and at their very counter the handing over was not the aim's step (kite's debtor, page 3; OR-12373).
const carry = `
  Kind debt. Measure owed(debt). Relation called(group). Relation spoke(group). Relation squared(group).
  Entity loan: debt "What you owe". Entity named: fact "Where it is". Entity found: fact "The way there".
  Place vale "the vale" is region.
  Place home "Glenwatch" is settlement within vale.
  Place shop "the herb-shop" is room within home outdoors.
  Place away "Fieldkeep" is settlement within vale.
  Place otherplace "the quarry-yard" is room within away outdoors.
  Passage out "the road out" is path between shop and otherplace.
  Company party "You" of 1 at shop.
  Person creditor "Falkor" at shop { Role "a herb-wife". Ancestry human. Peaceable. Pronouns she. }
  Person other "Lothar" at otherplace { Role "a storekeeper". Ancestry human. Peaceable. Pronouns he. }
  Initially Set owed(loan) to 50. Initially Assert inDebtTo(party, creditor). Initially Assert spoke(party).
${DebtShapes.written('carry', { carried: 'a sack of reed', othertown: 'Fieldkeep' }).replace(/^.*Entity other: group.*$/m, '')}
  Goal false.`;
describe('the load carried for a debt', () => {
  it('is led to the merchant it is for, handed over there, and its purse led home', async () => {
    const t = await Tiny.start(carry, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' } as never],
      horizon: ['belongings'] });
    const led = () => t.gold.map(a => a.for ?? a.subject ?? a.label);
    await t.play('to take the debt in work');
    t.follow('carry_go');
    expect(led()).toEqual(['Enter Fieldkeep']);
    await t.play('To the quarry-yard');
    expect(led()).toEqual(['t__carry_hand']);
    await t.play('a sack of reed from');
    t.follow('carry_return');
    await t.play('To the herb-shop');
    expect(led()).toEqual(['t__carry_back']);
    await t.play('the purse from');
    expect(t.screen.aims ?? []).toEqual([]);
  });
});
