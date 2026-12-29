import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { QuestionAsked } from '../../../src/frame/question-asked';
import { Fold } from '../../../src/presentation/fold';
import type { Frame } from '../../../src/creation/protocol';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold to the creditor (the owner's play of 3
// December, OR-7352: the debt's coin in hand at the creditor's counter, nothing gold for nineteen to thirty-one acts).
// "Pay your debt" is a thing to say to the creditor, in the talk behind the trade; trading, nothing on the counter's
// page was gold, and Back to the talk bore nothing. Back now bears what is to be said beside the trade, so the gold
// goes on from the counter to the paying, in every client's question (the terminal's, here, as the page's).
const store = `
  Place shop "the store" is room indoors.
  Company party "You" of 1 at shop. Initially Set quantity(party, gold) to 60.
  Person creditor "Cedric" at shop { Profession innkeeper. Peaceable.
    Offers lodging "a bed and supper" for 3 coin. }
  Relation squared(group).
  Topic pay with creditor "Pay Cedric your debt" when not squared(actor) once {
    Says "Cedric counts it twice. 'We're square.'".
    On discuss { Decrease quantity(actor, gold) by 55. Assert squared(actor). }
  }
  Objective paid when not squared(party) toward creditor "You have the 55 coin you owe Cedric: pay it.".
  Goal false.`;
// The rows the question asks now, each with its mark's tone, as the terminal settles it (QuestionAsked).
const asked = (t: Tiny) => {
  const q = QuestionAsked.settle(t.session, MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame));
  const talk = q.talk!;
  return talk.rows.map(r => `${r.label}${Fold.mark(talk.marks[r.id] ?? [], true)?.tone === 'gold' ? ' (gold)' : ''}`);
};
describe('World › Gold to the creditor', () => {
  it('goes on from the counter, by Back, to paying the debt', async () => {
    const t = await Tiny.start(store, { horizon: ['services'] });
    t.follow('paid');
    await t.perform('talk_to(t__creditor)');
    expect(asked(t)).toContain('Pay your debt · 55 coin (gold)');
    await t.perform('focus:trade:on');
    expect(asked(t)).toContain('Back to talking (gold)');
  });
});
