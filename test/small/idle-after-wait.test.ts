import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { CompanyRecall } from '../../src/presentation/company-recall';

// A place left twice with nothing done there is idle (CompanyRecall.idle), and a wait is nothing done (OR-9575; the
// maturity helper's walk of s7, entered-1223: the commoner, the aim followed waiting on the barrow's crown, was led
// from Garret's store to the fallen stones by one aim held and back by the other, five times each over forty moves.
// The pause the page's walkers take on arriving after a journey had counted as a stay, so neither place ever went idle,
// and the held aims' ways were led as fresh each time.)
const town = `
  Place town "Holm" is settlement at 0, 0.
  Place yard "the yard" is room within town at 0, 0 outdoors.
  Place shop "the store" is room within town at 1, 0 indoors.
  Passage door "the store's door" is door between yard and shop.
  Company party "You" of 1 at yard.
  Goal false.`;
describe('a place left twice with nothing done there but waiting', () => {
  it('is idle, a wait no stay', async () => {
    const t = await Tiny.start(town, { horizon: ['needs'] });
    for (let n = 0; n < 2; n++) { await t.play('To the store', '^Wait a while', 'To the yard', '^Wait a while'); }
    const recall = CompanyRecall.of(t.campaign);
    expect([recall.idle('t__shop'), recall.idle('t__yard')]).toEqual([true, true]);
  }, 30000);
});
