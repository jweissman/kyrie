import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TalkStage } from '../../../web/reader/stage/talk-stage';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { QuestionAsked } from '../../../src/frame/question-asked';
import { Fold } from '../../../src/presentation/fold';
import type { Frame } from '../../../src/creation/protocol';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › A deal, to the sale (the owner, 24 December:
// "If it's green to talk with a trader because of a deal, it should be green to trade with them, and then you should be
// brought into trade on the side appropriate to the deal"; DR-405). One deal is followed from the place it is seen in
// to the sale itself: every row on the way is marked, and Trade opens on the side the deal is on. Where nothing there
// is marked, a trader with both sides to them asks which first (DR-268, OR-9745).
const store = (carried: string, more = '') => `
  Place vale "the vale" is settlement.
  Place shop "the store" is room within vale indoors.
  Company party "You" of 1 at shop.
  Initially Set quantity(party, gold) to 10.
  Person levan "Levan" at shop { Role "a storekeeper". Ancestry human. Peaceable. Pronouns she. Sells torch for 1 coin from 6. }
  Initially Assert buysValuables(levan). Initially Set purse(levan) to 600. Initially Set quantity(levan, gold) to 600.
  Initially Assert dealsIn(levan, trade_gear).
  ${carried} ${more}
  Goal false.`;
const ring = 'Item ring "a gold ring" is grave_rings at shop.';
const hero = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' } as never];
const begun = (world: string) => Tiny.start(world, { horizon: ['belongings', 'services'], party: hero });
const asked = (t: Tiny) => {
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  const talk = QuestionAsked.settle(t.session, frame).talk!;
  return talk.rows.map(r => ({ label: r.label, does: r.command, mark: Fold.mark(talk.marks[r.id] ?? [], true)?.tone }));
};
// The talk as the page draws it: the lines of its menu that show a mark. A line's mark is drawn only where the line is
// classed as marked (talk.css), so that a colour in the markup alone is not one seen.
const lit = (t: Tiny) => {
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  const question = QuestionAsked.settle(t.session, frame), talk = question.talk!.talk;
  const app = { state: { frame: { ...frame, question }, asked: [], talk: [], open: [], keyed: false },
    menu: { talk, choices: talk.replies },
    props: { query: new URLSearchParams() } } as never;
  const lines = renderToStaticMarkup(createElement(TalkStage.View, { app, talk })).split('<li').slice(1);
  const toned = lines.filter(l => l.includes('role="img"'));
  const said = (l: string) => /row-label[^>]*>(?:<[^>]*>)*([^<]*)/.exec(l)?.[1];
  expect(toned.filter(l => !/^[^>]*class="[^"]*\bmarked\b/.test(l)).map(said)).toEqual([]);
  return toned.map(said);
};
const row = (t: Tiny, label: RegExp) => asked(t).find(r => label.test(r.label));
describe('World › A deal, to the sale', () => {
  it('marks Trade as the talk was marked, opens it on selling, and marks the sale first of the list', async () => {
    const t = await begun(store(ring));
    await t.perform('take_item(t__ring,t__member_party_1)');
    await t.perform('talk_to(t__levan)');
    const trade = row(t, /^Trade/)!;
    expect(trade.mark).toBe('green');
    expect(trade.does).toBe('focus:trade:sell');
    expect(lit(t)).toEqual(['Trade']);
    await t.perform(trade.does!);
    expect(lit(t)).toEqual([expect.stringMatching(/^Sell a gold ring/)]);
    expect(asked(t)[0]).toMatchObject({ label: expect.stringMatching(/^Sell a gold ring/), mark: 'green' });
    expect(asked(t).filter(r => r.mark).length).toBe(1);
    expect(row(t, /^Buy…/)).toBeDefined();
  });
  // One who has named the thing and its price (Buys …) is a deal as a dealer in valuables is, and was marked by nothing
  // (OR-11189); what is worn is none, whoever would have it.
  it('is a deal to one who named a price for the thing, from the place on, and none for what is worn', async () => {
    const asks = `Initially Set pays(levan, grave_rings) to 8. Initially Set pays(levan, battleaxe) to 9.
      Place loft "the loft" is room. Item spare "a spare axe" is battleaxe at loft.`;
    const t = await begun(store(ring, asks));
    const led = () => (t.leaf.glance?.acts ?? []).find(a => a.subject === 't__levan');
    expect(led()?.aspects ?? []).toEqual([]);
    await t.perform('take_item(t__ring,t__member_party_1)');
    // Led as the sale itself since 28 December (OR-13283), and in the talk, opened all the same, marked no less.
    expect(led()).toMatchObject({ aspects: ['payoff'], label: 'Sell a gold ring to Levan', note: '8 coin' });
    await t.perform('talk_to(t__levan)');
    const trade = row(t, /^Trade/)!;
    expect(trade).toMatchObject({ does: 'focus:trade:sell', mark: 'green' });
    await t.perform(trade.does!);
    expect(asked(t).filter(r => r.mark).map(r => r.label)).toEqual([expect.stringMatching(/^Sell a gold ring/)]);
    expect(row(t, /battleaxe/)).toMatchObject({ mark: undefined });
  });
  it('asks which side first where neither is marked, each a row, and either opens its own', async () => {
    const t = await begun(store(''));
    await t.perform('talk_to(t__levan)');
    const trade = row(t, /^Trade/)!;
    expect(trade).toMatchObject({ does: 'focus:trade:ask', mark: undefined });
    expect(row(t, /^Something else/)).toBeUndefined();
    await t.perform(trade.does!);
    expect(asked(t).map(r => r.label)).toEqual(['Buy…', 'Sell…', 'Back']);
    await t.perform(row(t, /^Sell/)!.does!);
    expect(asked(t)[0]!.label).toMatch(/^Sell /);
    await t.perform('focus:trade:off');
    expect(row(t, /^Trade/)).toBeDefined();
  });
});
