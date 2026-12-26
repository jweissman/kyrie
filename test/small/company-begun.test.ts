import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { CompanyRecall } from '../../src/presentation/company-recall';

// What the company remembers before anything is done is how the world begins: made once for the page that asks for it
// of each trader and each aim (OR-7850), and the same again when all that was done is taken back, with nothing kept of
// what was undone.
const town = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place shop "the store" is room within town indoors.
  Passage door "the store's door" is door between yard and shop.
  Company party "You" of 1 at yard.
  Goal false.`;
it('is made once with nothing done, and holds nothing of what was undone', async () => {
  const t = await Tiny.start(town, { horizon: ['needs'] }), c = t.campaign, begun = CompanyRecall.of(c), mark = c.mark();
  const been = (r: CompanyRecall) => ['t__yard', 't__shop'].map(p => r.been(p));
  expect([CompanyRecall.of(c) === begun, been(begun)]).toEqual([true, [true, false]]);
  await t.play('To the store', 'To the yard', 'To the store');
  expect(been(CompanyRecall.of(c))).toEqual([true, true]);
  c.undo(mark);
  expect([c.history.length, been(CompanyRecall.of(c))]).toEqual([0, [true, false]]);
});
