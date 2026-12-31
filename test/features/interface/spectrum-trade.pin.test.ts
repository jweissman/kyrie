import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReaderApp } from '../../../web/reader/reader-app';
import type { Choice } from '../../../src/presentation/choice-list';
import type { Ware } from '../../../src/frame/wares';
import { TradeQuestion } from '../../../src/frame/trade-question';
import { ZxScreen } from '../../../web/reader/spectrum/zx-screen';
import { ZxTrade } from '../../../web/reader/spectrum/zx-trade';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Trade in the Spectrum (the owner, 29
// November: "Trade broke the ZX spectrum view pretty badly"; "the trade issue was because an item had a long subtitle,
// it broke layout"; OR-2222, OR-2551): a template of its own, drawn from the engine's trade question and nothing
// else. Its rows are the question's rows in the question's order, one side of the trade at a time (TradeQuestion:
// buying first, its wares and services one list the engine hints, doc/design/menu-items.md rule 10; then selling),
// the turn to the other side and Back the engine's, Back last; a ware's row
// has its price at the right and how few are left under it, a sale's what it fetches, each read from the row's own
// price; a ware dearer than the purse is quiet and shut; the purse in the status line; what the trader buys said in a
// line, and what they would buy and cannot pay for and what nothing buys shut rows of the question; and a row's
// longest aside wraps inside its words' column.
class Store {
  static readonly long = 'Needs trapwork: no one in the company can use it now, and the keeper will not do it for you today';
  static row(id: string, label: string, extra: Partial<Choice> = {}): Choice {
    return { id: `levan/0:${id}`, label, tone: 'person', ...extra };
  }
  static trading(): { sales: Choice[]; services: Choice[]; wares: Ware[]; short: { name: string; pays: number }[] } {
    const sell = (what: string, coin: number) => Store.row(`Sell ${what} — ${coin} coin`, `Sell ${what}`,
      { command: `sell_ware(${what.replace(/\W/g, '')},levan)`, does: 'sell_ware', priced: { coin } });
    const buy = (name: string, price: number, extra: Partial<Choice> = {}) => Store.row(`Buy/0:${name} — ${price} coin`, name,
      { command: `buy_item(${name},party_1)`, does: 'buy_item', priced: { coin: price }, ...extra });
    const torch = buy('A torch', 1), plate = buy('Plate mail', 100, { disabled: 'It costs 100 coin, and you have 12.' });
    delete plate.command;
    const rest = Array.from({ length: 6 }, (_, i) => buy(`A spike ${i + 1}`, 1));
    const services = [Store.row('Mend the strap', 'Mend the strap', { disabled: Store.long }),
      Store.row('Haggle with Levan · an even chance · one try', 'Haggle with Levan · an even chance · one try', { command: 'haggle_wares(levan)' })];
    const wares: Ware[] = [{ name: 'Torch', price: 1, stock: 8, kind: 'torch', buy: torch },
      { name: 'Plate mail', price: 100, stock: 1, kind: 'plate', buy: plate },
      ...rest.map((r, i) => ({ name: `Spike ${i + 1}`, price: 1, stock: 2, kind: `spike${i}`, buy: r })),
      { name: 'Lamp oil', price: 1, stock: 3, kind: 'oil' }];
    return { sales: [sell('a battleaxe', 2), sell('a torch', 1)], services, wares,
      short: [{ name: 'A string of rings', pays: 30 }] };
  }
  // The engine's page of the trade, as the question asks it.
  static rows(page = 0): { rows: Choice[]; of: number } {
    const asked = TradeQuestion.rows(Store.trading(), { page, who: 'Levan', purse: 12 });
    return { rows: asked.rows, of: asked.page.of };
  }
  static app(page = 0): ReaderApp {
    const { rows } = Store.rows(page), t = Store.trading();
    const portrait = { large: 'paintings/large/levan.webp', focus: 30 };
    const talk = { talk: { subject: { id: 'levan', name: 'Levan', portrait } },
      trading: true, dismiss: TradeQuestion.back, rows, sales: t.sales, marks: {},
      page: { at: page, of: Store.rows(page).of },
      lines: [{ kind: 'you', text: 'Buy a lantern' }, { kind: 'telling', text: 'Levan is paid.' }],
      wares: t.wares, buys: [{ name: 'Chapel plate', price: 12 }, { name: 'Grave rings', price: 8 }], short: t.short };
    return { state: { frame: { screen: { purse: { coin: 12, rations: 2, other: [] }, place: { id: 'store', name: 'Levan\'s store' },
      elapsed: 600, trade: [], party: [] }, leaf: {}, question: { talk } } },
    props: { query: new URLSearchParams() }, back: () => undefined } as unknown as ReaderApp;
  }
  // Every page's rows as the Spectrum draws them.
  static every(): ReturnType<typeof ZxTrade.parts>['rows'] {
    return Array.from({ length: Store.rows().of }, (_, page) => ZxTrade.parts(Store.app(page)).rows).flat();
  }
  static html(page = 0): string {
    return renderToStaticMarkup(createElement(ZxScreen.View, { parts: ZxTrade.parts(Store.app(page)) }));
  }
}

describe('Interface › Trade in the Spectrum', () => {
  // A blind player bought a lantern by its number, and read that it burns oil once it was theirs (OR-13529).
  it('says on a lamp\'s row, lit or not, that the company has no oil for it', () => {
    const lamp = Store.row('Buy/0:A lantern', 'A lantern', { priced: { coin: 5, left: 2 }, follows: 'you have no oil' });
    expect(ZxTrade.row({ id: 'l', label: 'A lantern', go: () => undefined }, lamp).aside).toBe('you have no oil');
    expect(ZxTrade.said([{ name: 'Chapel plate', price: 12 }, { name: 'Grave rings', price: 8 }])[0]!.text)
      .toBe('Buys chapel plate for 12 coin, grave rings for 8.');
  });
  it('is a template of its own, its rows the engine\'s trade question\'s page in its order, the engine\'s pages', () => {
    const parts = ZxTrade.parts(Store.app()), engine = Store.rows().rows.map(r => r.id);
    expect(parts.kind).toBe('trade');
    expect(parts.rows.map(r => r.id)).toEqual(engine);
    const html = Store.html();
    expect(html).toContain('data-template="trade"');
    const drawn = (h: string) => [...h.matchAll(/data-row="([^"]+)"/g)].map(m => m[1]!.replace(/&#x27;/g, '\''));
    // A side: the engine's list and its turn; nothing paged by the Spectrum's own count.
    expect(drawn(html)).toEqual(engine);
    expect(engine.at(-1)).toBe(TradeQuestion.more);
    // Every row reached on the engine's two sides, the turn last on each, and going back in the console line of both.
    const pages = Array.from({ length: Store.rows().of }, (_, page) => drawn(Store.html(page)));
    expect(pages.length).toBe(2);
    for (const page of pages) { expect(page.at(-1)).toBe(TradeQuestion.more); }
    expect([0, 1].map(page => ZxTrade.parts(Store.app(page)).rail?.map(r => r.label))).toEqual([['Back to talking'], ['Back to talking']]);
    expect(new Set(pages.flat()).size).toBe(Store.trading().sales.length + 1 + 6 + 2 + 1 + 2 + 1);
    // Where the engine hints the side a list (rule 10), longer than the screen holds, the frame turns it.
    const listed = Store.app();
    const t = (listed.state.frame!.question!.talk as unknown as Record<string, unknown>);
    t.list = TradeQuestion.rows(Store.trading(), { page: 0, who: 'Levan', purse: 12 }).list;
    expect(ZxTrade.parts(listed).paged).toBe(false);
    // The list one item (rule 10; OR-9020): its entries turned within it four a page, the turn to the other side under
    // every page of it, never paged away among its entries. Until 21 December the frame turned the side's rows four at
    // a time, wares and Sell… alike, so that stood only on the last of its pages.
    const side = ZxTrade.parts(listed), entries = side.rows.length - side.fixed!;
    expect(side.fixed).toBe(1);
    const turned = Array.from({ length: Math.ceil(entries / 4) }, (_, page) => ZxScreen.paged(side.rows,
      { per: 4, page, fixed: side.fixed! }).rows.map(r => r.id));
    expect(turned.length).toBeGreaterThan(1);
    // Turned both ways by the hand as by the keys, from its second page on (OR-12070).
    const under = (n: number) => ['zx-more', ...n > 0 ? ['zx-earlier'] : [], TradeQuestion.more];
    turned.forEach((page, n) => {
      expect(page.slice(-under(n).length)).toEqual(under(n));
      expect(page.length).toBeLessThanOrEqual(4 + under(n).length);
    });
    expect(new Set(turned.flatMap((p, n) => p.slice(0, -under(n).length))).size).toBe(entries);
    // A purchase makes the screen anew, and it opens on the page it was made from (the blind run at 79405209: three
    // things bought from the seventh of nine pages took eighteen presses), no further than the list then goes; another
    // counter, or its other side, opens on its first.
    const last = turned.length - 1, held = { by: side.keeps!, page: last };
    expect(ZxScreen.opens(side, 4, held)).toBe(last);
    expect(ZxScreen.opens({ ...side, rows: side.rows.slice(-5) }, 4, held)).toBe(0);
    expect(ZxScreen.opens({ ...side, keeps: 'trade:another:0' }, 4, held)).toBe(0);
    expect([side.keeps, ZxTrade.parts(Store.app(1)).keeps]).toEqual(['trade:levan:0', undefined]);
    const shown = renderToStaticMarkup(createElement(ZxScreen.View, { parts: side }));
    expect(drawn(shown).at(-1)).toBe(TradeQuestion.more);
  });
  it('puts the purse beside the trader\'s name, each ware\'s price at its right and a sale\'s takings, from the row\'s price', () => {
    const html = Store.html(0), rows = Store.every();
    expect(html).toContain('<span class="zx-rest"> · 12 coin</span></h1>');
    const row = (id: string) => rows.find(r => r.id.endsWith(id))!;
    expect(row('Sell a battleaxe — 2 coin')).toMatchObject({ label: 'Sell a battleaxe', price: '+2' });
    expect(row('Buy/0:A torch — 1 coin')).toMatchObject({ label: 'A torch', price: '1' });
    expect(row('Buy/0:A torch — 1 coin').aside).toBeUndefined();
    expect(row('Buy/0:A spike 1 — 1 coin')).toMatchObject({ label: 'A spike 1', price: '1', aside: '2 left' });
    // Dearer than the purse: quiet and shut, its price dim, the purse said once above, not again on the row.
    expect(row('Buy/0:Plate mail — 100 coin')).toMatchObject({ label: 'Plate mail', price: '100', dear: true,
      shut: 'It costs 100 coin, and you have 12.' });
    expect(html).toMatch(/class="zx-row( lit)? shut"[^>]*data-row="levan\/0:Buy\/0:Plate mail — 100 coin"/);
    expect(html).toContain('<span class="zx-price dear">100</span>');
  });
  it('says what the trader buys in a line, and draws what cannot be had today as the question\'s shut rows', () => {
    const parts = ZxTrade.parts(Store.app()), lines = parts.lines.map(l => l.text), rows = Store.every();
    expect(lines).toContain('Buys chapel plate for 12 coin, grave rings for 8.');
    expect(lines.slice(0, 2)).toEqual(['> Buy a lantern', 'Levan is paid.']);
    expect(rows.find(r => r.label === 'Sell a string of rings')).toMatchObject({ price: '+30',
      shut: 'Levan has not the coin for it today' });
    expect(rows.find(r => r.label === 'Lamp oil')).toMatchObject({ price: '1', shut: 'Not to be bought today',
      aside: '3 left' });
  });
  it('wraps a row\'s longest aside inside its words\' column, never beside it', () => {
    const page = Array.from({ length: Store.rows().of }, (_, p) => p)
      .find(p => ZxTrade.parts(Store.app(p)).rows.some(r => r.label === 'Mend the strap'))!;
    const parts = ZxTrade.parts(Store.app(page)), mend = parts.rows.find(r => r.label === 'Mend the strap')!;
    expect(mend.shut).toBe(Store.long);
    const html = renderToStaticMarkup(createElement(ZxScreen.View, { parts }));
    expect(html).toContain(`<span class="zx-words">Mend the strap<span class="zx-aside">${Store.long}</span></span>`);
  });
});
