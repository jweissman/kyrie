import { describe, expect, it } from 'bun:test';
import { QuestionAsked } from '../../src/frame/question-asked';
import type { Frame } from '../../src/creation/protocol';
import { Tiny } from '../support/tiny';

// The question a talk's row is titled by is bound to it as it is offered, its own act and whom it is asked of (OR-8079,
// DR-544): it had been found again at the press from the row's title and its place among the four, so that words
// changed could change the act. Called otherwise, or stood elsewhere, the row asks the same, and the receipt names the
// act and the person.
const kitchen = `
  Place kitchen "the kitchen" is room indoors.
  Company party "You" of 1 at kitchen.
  Person brother "Wat" at kitchen { Role "your brother". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert kin(party, brother).
  Topic father with brother "Ask Wat about Father" when true { Says "'He took the cart to the fair,' says Wat.". }
  Topic cart with brother "Ask Wat about the cart" when true { Says "'It came back on its own,' says Wat.". }
  Goal false.`;
describe('a led question', () => {
  it('asks the act it was offered with, whatever it is called and wherever it stands, and its receipt says which', async () => {
    const father = { act: 't__father(party,t__kitchen)', command: 't__father', of: 't__brother' };
    for (const change of ['none', 'called', 'moved', 'gone'] as const) {
      const t = await Tiny.start(kitchen, { horizon: [] }), frame = { screen: t.screen, leaf: t.leaf } as Frame;
      const place = QuestionAsked.settle(t.session, frame).place!, row = place.rows[0]!;
      expect(row.asks).toEqual(father);
      if (change === 'called') { row.label = 'Ask Wat about the cart'; place.depths = {}; }
      if (change === 'moved') { place.rows.reverse(); place.promoted = 0; place.page.at = 1; }
      // Offered with an act that no longer stands, though one of its name does: the talk is opened, and nothing asked.
      if (change === 'gone') { row.asks = { ...father, act: 't__father(party,t__yard)' }; }
      await t.perform(row.command!);
      const receipt = t.session.receipts.at(-1)!;
      const steps = t.session.transcript.steps.map(s => s.command);
      expect(steps).toEqual(change === 'gone' ? ['talk_to(t__brother)'] : ['talk_to(t__brother)', 't__father']);
      expect(receipt.asked).toEqual(change === 'gone' ? undefined : { act: father.act, of: father.of });
      expect(receipt.act?.declaration).toBe(change === 'gone' ? 'talk_to' : 'father');
    }
  });
});
