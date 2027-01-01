import { describe, expect, it } from 'bun:test';
import { QuestionAsked } from '../../src/frame/question-asked';
import { ScreenModel } from '../../src/ui/screen-model';
import { Tiny } from '../support/tiny';

// Whoever keeps a shop has Trade on the first page of their talk, and a page of a talk says which of how many it is
// (OR-12758; careful-reader-v3-13, P85 to P88: Ziven's "Something else…" gave one new row a turn, uncounted, beside
// "Ask Ziven to go on" on every page, and Trade came on the fourth).
const store = (more = '') => `
  Place shop "the store" is room.
  Company party "You" of 1 at shop.
  Initially Set quantity(party, gold) to 10.
  Person ziven "Ziven" at shop { Role "a storekeeper". Ancestry human. Peaceable. Pronouns he.
    Sells torch for 1 coin from 6. Sells rope for 1 coin from 2. }
  Topic halls with ziven "Ask Ziven about the halls" when true
    { Says "'My uncle went down,' says Ziven. 'He came out humming. He hummed till he died. I have his stone.'". }
  Topic matter with ziven "Ask Ziven how things are" when true { Says "'Trade is slow,' says Ziven.". }
  Topic keeps with ziven "Ask Ziven how the store keeps" when true { Says "'It keeps,' says Ziven.". }
  Topic rain with ziven "Ask Ziven about the rain" when true { Says "'Rain by dark,' says Ziven.". }
  ${more}
  Goal false.`;
const start = async (kyr: string, asked: { weighty?: string[]; paying?: string[] } = {}) => {
  const t = await Tiny.start(kyr, { horizon: ['inhabitants', 'belongings', 'services'], unread: true });
  await t.perform('talk_to(party,t__ziven,t__shop)');
  const talk = () => QuestionAsked.drawn(t.session, { screen: { ...ScreenModel.build(t.campaign), ...asked },
    leaf: t.leaf })
    .question.talk!;
  const rows = () => talk().rows.map(r => r.label);
  const press = async (label: string) => {
    const { rows: asked, dismiss } = talk(), { command } = [...asked, dismiss].find(r => r.label.startsWith(label))!;
    if (command!.startsWith('focus:')) { await t.session.command({ key: command! }); } else { await t.perform(command!); }
    return rows();
  };
  return { t, rows, press };
};
describe('a shopkeeper\'s talk', () => {
  it('has Trade on its first page, after what there is to say, and one name for the turn on every page', async () => {
    const { rows, press } = await start(store());
    expect(rows()).toEqual(['Ask about the halls', 'Ask how things are', 'Trade', 'Something else…']);
    expect(await press('Something else…')).toEqual(['Ask how the store keeps', 'Ask about the rain',
      'Something else…']);
    expect((await press('Something else…'))[2]).toBe('Trade');
  });
  it('has it there after an answer cut short, asked to go on with on the first page alone', async () => {
    const { rows, press } = await start(store());
    expect(await press('Ask about the halls')).toEqual(['Ask Ziven to go on', 'Ask how things are', 'Trade',
      'Something else…']);
    expect((await press('Something else…')).slice(0, 2)).toEqual(['Ask how the store keeps', 'Ask about the rain']);
    expect(rows()).toHaveLength(4);
  });
  it('is come back to from the goods, Trade on its page still, and once everything has been asked', async () => {
    const { rows, press } = await start(store());
    const first = rows();
    await press('Trade');
    // Left by the talk's dismiss, its × in the corner, and by no row of its own (OR-13456).
    expect(rows()).toEqual(['A torch', 'A coil of rope']);
    await press('A torch');
    expect(await press('Back to talking')).toEqual(first);
    for (const label of ['Ask about the halls', 'Ask Ziven to go on']) { await press(label); }
    expect(rows()).toContain('Trade');
  });
  // At Myriil's the work on the board, which pays, and a plain question an aim had sent the company with, both held
  // their rows against Trade, and the second held its row against the blue question too, which fell past the page.
  it('keeps a question an aim sent the company with from Trade, and never from a colour the page would lose', async () => {
    const blue = `Entity rains: fact "It rains at dark.".
      Topic dark with ziven "Ask Ziven about the dark" when true
        { Says "'Dark by six.'". On discuss { Assert knows(party, rains). } }`;
    const first = async (paying: string[]) =>
      (await start(store(blue), { weighty: ['t__matter'], paying })).rows().slice(0, 3);
    expect(await first([])).toEqual(['Ask how things are', 'Ask about the dark', 'Trade']);
    expect(await first(['t__halls'])).toEqual(['Ask about the halls', 'Ask how things are', 'Ask about the dark']);
  });
});
