import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QuestionAsked } from '../../src/frame/question-asked';
import { TradeQuestion } from '../../src/frame/trade-question';
import { ScreenModel } from '../../src/ui/screen-model';
import type { ReaderApp } from '../../web/reader/reader-app';
import { ZxAttention } from '../../web/reader/spectrum/zx-attention';
import { ZxRows, type ZxRow } from '../../web/reader/spectrum/zx-rows';
import { ZxScreen } from '../../web/reader/spectrum/zx-screen';
import { ZxTrade } from '../../web/reader/spectrum/zx-trade';
import { Tiny } from '../support/tiny';

// Where the Spectrum's light rests as a screen comes, which is what Enter takes (OR-11880): in a talk, Enter pressed
// twice on the first question had asked it twice ("Edwy tells it you over again, patiently"), the light left on it
// though it was answered. The hand's half is test/press-guard-browser.
describe('the row the Spectrum lights as a screen comes', () => {
  const row = (id: string, more: Partial<ZxRow> = {}): ZxRow => ({ id, label: id, go: () => undefined, ...more });
  it('is the first with something still to give', () => {
    expect(ZxRows.first([row('brother', { spent: true }), row('bell', { shut: 'not now' }), row('mine'), row('leave')])).toBe(2);
    expect(ZxRows.first([row('mine'), row('leave')])).toBe(0);
  });
  it('is the first of all where none has', () => {
    expect(ZxRows.first([row('brother', { spent: true }), row('bell', { spent: true })])).toBe(0);
    expect(ZxRows.first([])).toBe(0);
  });
  // The elders' trade, which no stranger has: its one row had been lit, and why was said over it and on it.
  it('is one that can be taken while there is one, and why they will not deal is said once (OR-12464)', async () => {
    const t = await Tiny.start(`Place town "the green" is room. Company party "You" of 1 at town.
      Person elders "the elders" at town { Role "the settlement's elders". Ancestry human. Peaceable. Pronouns they.
        Offers lodging "a bed in their houses" for 0 coin. }
      Topic wells with elders "Ask the elders about the well" when true { Says "'It is deep,' say the elders.". }
      Initially Assert refusesService(elders, party).
      Goal false.`, { horizon: ['inhabitants', 'belongings', 'services'], unread: true });
    await t.perform('talk_to(party,t__elders,t__town)');
    await t.session.command({ key: 'focus:trade:on' });
    const frame = QuestionAsked.drawn(t.session, { screen: ScreenModel.build(t.campaign), leaf: t.leaf });
    const app = { state: { frame, open: [] }, props: { query: new URLSearchParams() }, back: () => undefined };
    const parts = ZxTrade.parts(app as unknown as ReaderApp);
    const html = renderToStaticMarkup(createElement(ZxScreen.View, { parts }));
    expect(html.match(/will not serve you/g)).toHaveLength(1);
    expect(/<div class="zx-now"><p[^>]*>(.*?)<\/div>/.exec(html)?.[1]).toBe('The elders will not serve you.</p>');
    expect(/class="zx-row lit[^"]*"[^>]*data-row="([^"]+)"/.exec(html)?.[1]).toBe(TradeQuestion.back.id);
    // The page that asks whether to buy or sell is a screen apart from the side come to, each lit anew.
    const { list, ...ask } = frame.question!.talk!;
    expect(list).toBeDefined();
    const asking = { ...app, state: { frame: { ...frame, question: { ...frame.question, talk: ask } }, open: [] } };
    expect(ZxTrade.parts(asking as unknown as ReaderApp).id).not.toBe(parts.id);
    expect(ZxRows.lights([row('mail', { shut: 'dear' }), row('oil', { spent: true })], 0)).toBe(1);
    expect(ZxRows.lights([row('mail', { shut: 'dear' })], 0)).toBe(0);
    expect(ZxRows.lights([row('mail', { shut: 'dear' })], -1)).toBe(-1);
    // As the engine says which row is attended: the first of those offered, the shut one.
    const was = ZxAttention.tell;
    ZxAttention.tell = () => Promise.resolve({ attended: 'mail' });
    try { expect(await ZxAttention.offered([row('mail', { shut: 'dear' }), row('oil')])).toBe(1); }
    finally { if (was) { ZxAttention.tell = was; } else { delete ZxAttention.tell; } }
  });
});
