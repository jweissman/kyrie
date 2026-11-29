import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReaderApp } from '../../../web/reader/reader-app';
import type { Choice } from '../../../src/ui/choice-list';
import type { Ware } from '../../../src/frame/wares';
import { ZxScreen } from '../../../web/reader/spectrum/zx-screen';
import { ZxTrade } from '../../../web/reader/spectrum/zx-trade';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Trade in the Spectrum (the owner, 29
// November: "Trade broke the ZX spectrum view pretty badly"; "the trade issue was because an item had a long subtitle,
// it broke layout"; OR-2222, OR-2551): a template of its own, drawn from the engine's trade question and nothing
// else. Its rows are the question's rows in the question's order, a page at a time with More… (the store at s0 has
// some forty: five sales, a haggle, the wares and Back); a ware's row has its price at the right and how few are left
// under it, a sale's what it fetches; a ware dearer than the purse is quiet and shut; the purse in the status line;
// what the trader buys, what they would buy and cannot pay for, and what is on the counter with no way to buy it are
// said in lines, never drawn as rows of the page's own; and a row's longest aside wraps inside its words' column.
class Store {
  static readonly long = 'Needs trapwork: no one in the company can use it now, and the keeper will not do it for you today';
  static row(id: string, label: string, extra: Partial<Choice> = {}): Choice {
    return { id: `levan/0:${id}`, label, tone: 'person', ...extra };
  }
  static rows(): { rows: Choice[]; wares: Ware[] } {
    const sell = (what: string, coin: number) => Store.row(`Sell ${what} — ${coin} coin`, `Sell ${what}`,
      { command: `sell_ware(${what.replace(/\W/g, '')},levan)`, does: 'sell_ware' });
    const buy = (name: string, price: number, extra: Partial<Choice> = {}) => Store.row(`Buy/0:${name} — ${price} coin`, name,
      { command: `buy_item(${name},party_1)`, does: 'buy_item', ...extra });
    const torch = buy('A torch', 1), plate = buy('Plate mail', 100, { disabled: 'It costs 100 coin, and you have 12.' });
    delete plate.command;
    const rest = Array.from({ length: 6 }, (_, i) => buy(`A spike ${i + 1}`, 1));
    const rows = [sell('a battleaxe', 2), sell('a torch', 1), torch, plate, ...rest,
      Store.row('Mend the strap', 'Mend the strap', { disabled: Store.long }),
      Store.row('Haggle with Levan · an even chance · one try', 'Haggle with Levan · an even chance · one try', { command: 'haggle_wares(levan)' }),
      { id: 'talk:back', label: 'Back', tone: 'person', command: 'focus:trade:off' } as Choice];
    const wares: Ware[] = [{ name: 'Torch', price: 1, stock: 8, kind: 'torch', buy: torch },
      { name: 'Plate mail', price: 100, stock: 1, kind: 'plate', buy: plate },
      ...rest.map((r, i) => ({ name: `Spike ${i + 1}`, price: 1, stock: 2, kind: `spike${i}`, buy: r })),
      { name: 'Lamp oil', price: 1, stock: 3, kind: 'oil' }];
    return { rows, wares };
  }
  static app(): ReaderApp {
    const { rows, wares } = Store.rows();
    const talk = { talk: { subject: { id: 'levan', name: 'Levan', portrait: { large: 'paintings/large/levan.webp', focus: 30 } } },
      trading: true, rows, sales: rows.slice(0, 2), marks: {}, lines: [{ kind: 'you', text: 'Buy a lantern' }, { kind: 'telling', text: 'Levan is paid.' }],
      wares, buys: [{ name: 'Chapel plate', price: 12 }, { name: 'Grave rings', price: 8 }],
      short: [{ name: 'A string of rings', pays: 30 }] };
    return { state: { frame: { screen: { purse: { coin: 12, rations: 2, other: [] }, place: { id: 'store', name: 'Levan\'s store' },
      elapsed: 600, trade: [], party: [] }, leaf: {}, question: { talk } } },
    props: { query: new URLSearchParams() }, back: () => undefined } as unknown as ReaderApp;
  }
  static html(): string {
    return renderToStaticMarkup(createElement(ZxScreen.View, { parts: ZxTrade.parts(Store.app()) }));
  }
}

describe('Interface › Trade in the Spectrum', () => {
  it('is a template of its own, its rows the engine\'s trade question\'s in its order, a page at a time', () => {
    const parts = ZxTrade.parts(Store.app()), engine = Store.rows().rows.map(r => r.id);
    expect(parts.kind).toBe('trade');
    expect(parts.rows.map(r => r.id)).toEqual(engine);
    const html = Store.html();
    expect(html).toContain('data-template="trade"');
    const drawn = [...html.matchAll(/data-row="([^"]+)"/g)].map(m => m[1]!.replace(/&#x27;/g, '\''));
    // A desk's page: seven of the question's rows and More…; every row reached on the pages after it, Back last.
    expect(drawn).toEqual([...engine.slice(0, 7), 'zx-more']);
    const pages = Array.from({ length: 2 },
      (_, page) => ZxScreen.paged(parts.rows, { per: 8, page }).rows.map(r => r.id));
    expect(pages.flat().filter(id => id !== 'zx-more')).toEqual(engine);
    expect(pages[1]!.at(-2)).toBe('talk:back');
  });
  it('puts the purse in the status line, each ware\'s price at its right and a sale\'s takings', () => {
    const html = Store.html(), parts = ZxTrade.parts(Store.app());
    expect(html).toMatch(/<span class="zx-status"[^>]*>12 COIN<\/span>/);
    const row = (id: string) => parts.rows.find(r => r.id.endsWith(id))!;
    expect(row('Sell a battleaxe — 2 coin')).toMatchObject({ label: 'Sell a battleaxe', price: '+2' });
    expect(row('Buy/0:A torch — 1 coin')).toMatchObject({ label: 'Torch', price: '1' });
    expect(row('Buy/0:A torch — 1 coin').aside).toBeUndefined();
    expect(row('Buy/0:A spike 1 — 1 coin')).toMatchObject({ label: 'Spike 1', price: '1', aside: '2 left' });
    // Dearer than the purse: quiet and shut, its price dim, the purse said once above, not again on the row.
    expect(row('Buy/0:Plate mail — 100 coin')).toMatchObject({ label: 'Plate mail', price: '100', dear: true,
      shut: 'It costs 100 coin, and you have 12.' });
    expect(html).toMatch(/class="zx-row shut"[^>]*data-row="levan\/0:Buy\/0:Plate mail — 100 coin"/);
    expect(html).toContain('<span class="zx-price dear">100</span>');
  });
  it('says what the trader buys, cannot pay for, and has with no way to buy it, as lines, not rows', () => {
    const parts = ZxTrade.parts(Store.app()), lines = parts.lines.map(l => l.text);
    expect(lines).toContain('Buys chapel plate (12), grave rings (8).');
    expect(lines).toContain('Would buy a string of rings for 30, and has not the coin today.');
    expect(lines).toContain('Also on the counter: lamp oil (1).');
    expect(lines.slice(0, 2)).toEqual(['> Buy a lantern', 'Levan is paid.']);
    expect(parts.rows.some(r => /lamp oil|string of rings/i.test(r.label))).toBe(false);
  });
  it('wraps a row\'s longest aside inside its words\' column, never beside it', () => {
    const parts = ZxTrade.parts(Store.app()), mend = parts.rows.find(r => r.label === 'Mend the strap')!;
    expect(mend.shut).toBe(Store.long);
    const page = ZxScreen.paged(parts.rows, { per: 8, page: 1 });
    const html = renderToStaticMarkup(createElement(ZxScreen.View, { parts: { ...parts, rows: page.rows.filter(r => r.id !== 'zx-more') } }));
    expect(html).toContain(`<span class="zx-words">Mend the strap<span class="zx-aside">${Store.long}</span></span>`);
  });
});
