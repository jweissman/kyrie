import { describe, expect, it } from 'bun:test';
import { QuestionAsked } from '../../src/frame/question-asked';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// Two of a company at a counter (OR-13999): what is bought to be worn or held asks whom it is for, and whatever else is
// bought goes to the one hand, as it does when it is picked up (Carriers). Asked of a whole world's counter, with
// somebody hired: the question had been a page that no counter ever came to.
const shop = `
  Place shop "the shop" is room.
  Person mabel "Mabel" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she.
    Sells dagger for 2 coin from 2. Sells torch for 1 coin from 6. Sells longsword for 90 coin from 1. }
  Company party "You" of 2 at shop.
  Goal false.`;
const rows = async (t: Tiny, ...presses: string[]) => {
  for (const press of presses) { await Played.perform(t.session, press); }
  t.look();
  return QuestionAsked.drawn(t.session, { screen: t.screen, leaf: t.leaf }).question.talk!.rows;
};
const open = ['focus:talk:t__mabel', 'focus:trade:on'];

describe('a thing on a counter', () => {
  it('to be worn or held asks which of the company it is for, and goes to whoever is named', async () => {
    const t = await Tiny.start(shop, { horizon: ['belongings', 'services'],
      party: ['Sibyl', 'Bran'].map(name => ({ name, raceId: 'human', classId: 'warrior' })) });
    t.journey.coin(20);
    t.look();
    const counter = await rows(t, ...open), row = (of: RegExp) => counter.find(r => of.test(r.label))!;
    expect([row(/dagger/i), row(/torch/i)].map(r => [r.label, r.command!.split('(')[0]]))
      .toEqual([['A dagger…', 'focus:ask:trade:dagger'], ['A torch', 'buy_item']]);
    // One that none of them can pay for is shut once.
    expect(counter.filter(r => /longsword/i.test(r.label)).map(r => [r.label, !!r.disabled])).toEqual([['A longsword', true]]);
    const whom = await rows(t, row(/dagger/i).command!);
    expect(whom.map(r => [r.label, r.priced?.versus])).toEqual([['A dagger for you', 'worse than your battleaxe'],
      ['A dagger for Bran', 'worse than the battleaxe in hand']]);
    await t.perform(whom[1]!.command!);
    expect(t.screen.items.filter(i => i.kind === 'dagger').map(i => i.ownerName)).toEqual(['Bran']);
  });
  // One alone is asked nothing and told nothing of whom it is for, and the price is said once, beside it.
  it('is named alone to one who goes alone', async () => {
    const t = await Tiny.start(shop.replace('of 2 at', 'of 1 at'), { horizon: ['belongings', 'services'] });
    t.journey.coin(20);
    t.look();
    expect((await rows(t, ...open)).filter(r => r.priced).map(r => [r.label, r.priced!.coin]))
      .toEqual([['A dagger', 2], ['A torch', 1], ['A longsword', 90]]);
  });
});
