import { describe, expect, it } from 'bun:test';
import type { Choice } from '../../src/presentation/choice-list';
import type { Ware } from '../../src/frame/wares';
import { TradeQuestion, type Trading } from '../../src/frame/trade-question';
import { Focusing, type Focus } from '../../src/session/focus';

// Trade's question is the engine's, whole (OR-2551): every row of it in its order, each price a field of its row
// (never read again from its words), what cannot be bought or sold today a shut row of it, and a long counter paged
// as the place's question is, More… and Back its own rows, so that every client draws the same pages and none pages
// a store or reads a price for itself. Setting-independent: a counter of its own, no world.
class Counter {
  static buy(name: string, price: number, extra: Partial<Choice> = {}): Choice {
    return { id: `levan/0:Buy/0:${name} — ${price} coin`, label: name, tone: 'person', command: `buy_item(${name},p1)`,
      does: 'buy_item', priced: { coin: price }, ...extra };
  }
  static trading(spikes = 10): Trading {
    const sell: Choice = { id: 'levan/0:Sell a battleaxe — 2 coin', label: 'Sell a battleaxe', tone: 'person',
      command: 'sell_ware(axe,levan)', does: 'sell_ware', priced: { coin: 2 } };
    const torch = Counter.buy('A torch', 1);
    const plate = Counter.buy('Plate mail', 100, { disabled: 'It costs 100 coin, and you have 12.' });
    delete plate.command;
    const spear = Counter.buy('A spear', 3, { command: undefined, children: [
      { id: 's:wenna', label: 'for Wenna · better than your club', tone: 'person', command: 'buy_item(spear,wenna)' },
      { id: 's:bran', label: 'for Bran', tone: 'person', command: 'buy_item(spear,bran)' }] });
    const rest = Array.from({ length: spikes }, (_, i) => Counter.buy(`A spike ${i + 1}`, 1));
    const wares: Ware[] = [{ name: 'torch', price: 1, stock: 8, kind: 'torch', buy: torch },
      { name: 'plate mail', price: 100, stock: 1, kind: 'plate', buy: plate },
      { name: 'spear', price: 3, stock: 2, kind: 'spear', buy: spear },
      ...rest.map((r, i) => ({ name: `spike ${i + 1}`, price: 1, stock: 2, kind: `spike${i}`, buy: r })),
      { name: 'lamp oil', price: 1, stock: 0, kind: 'oil' }];
    const haggle: Choice = { id: 'levan/0:Haggle', label: 'Haggle with Levan', tone: 'person', command: 'haggle_wares(levan)' };
    return { sales: [sell], services: [haggle], wares, short: [{ name: 'A string of rings', pays: 30 }] };
  }
  static page(page: number, spikes?: number) {
    return TradeQuestion.rows(Counter.trading(spikes), { page, who: 'Levan, the chandler', purse: 12 });
  }
}

describe('trade\'s question', () => {
  it('pages a long counter, More… and Back its own rows, every row reached once, Back last on every page', () => {
    const first = Counter.page(0);
    // Three a page and Back: four acts, More… the page turned apart (the owner, 1 December: four wares and Back had
    // been five acts on one page).
    expect(first.page).toEqual({ at: 0, of: 6 });
    expect(first.rows.filter(r => r.id !== TradeQuestion.more).length).toBe(4);
    expect(first.rows.length).toBe(TradeQuestion.room + 2);
    expect(first.rows.at(-2)).toMatchObject({ id: TradeQuestion.more, command: 'focus:page:1', label: 'More…' });
    expect(first.rows.at(-1)).toMatchObject({ id: TradeQuestion.back, command: 'focus:trade:off' });
    const pages = [0, 1, 2, 3, 4, 5].map(n => Counter.page(n).rows);
    for (const rows of pages) { expect(rows.at(-1)!.id).toBe(TradeQuestion.back); }
    expect(pages[5]!.at(-2)).toMatchObject({ command: 'focus:page:6', label: 'Back to the first' });
    const ids = pages.flat().map(r => r.id).filter(id => id !== TradeQuestion.more && id !== TradeQuestion.back);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(1 + 1 + 1 + 1 + 2 + 10 + 1 + 1);
    // Round to the first: no page is lost by turning past the last.
    expect(Counter.page(6).rows.map(r => r.id)).toEqual(pages[0]!.map(r => r.id));
  });
  it('keeps a short counter on one page, with no More…', () => {
    const t = Counter.trading(0);
    const one = TradeQuestion.rows({ ...t, wares: t.wares.slice(0, 1), short: [] }, { page: 0, who: 'Levan', purse: 12 });
    expect(one.rows.length).toBe(1 + 1 + 1 + 1);
    expect(one.page).toEqual({ at: 0, of: 1 });
    expect(one.rows.some(r => r.id === TradeQuestion.more)).toBe(false);
  });
  it('orders sales, what cannot be paid for, the wares and the services, each price its row\'s own', () => {
    const rows = [0, 1, 2, 3, 4, 5].flatMap(n => Counter.page(n).rows);
    const at = (label: string) => rows.find(r => r.label === label)!;
    expect(rows[0]).toMatchObject({ label: 'Sell a battleaxe', priced: { coin: 2, fetches: true } });
    expect(rows[1]).toMatchObject({ id: 'trade:short:A string of rings', label: 'Sell a string of rings',
      disabled: 'Levan has not the coin for it today', priced: { coin: 30, fetches: true } });
    expect(rows[1]!.command).toBeUndefined();
    expect(at('A torch')).toMatchObject({ command: 'buy_item(A torch,p1)', priced: { coin: 1, left: 8 } });
    // Beyond the purse, dear, by the purse and the price (no words read).
    expect(at('Plate mail').priced).toEqual({ coin: 100, left: 1, dear: true });
    // A ware bought for one of the company: a row for each in the act's own words, its comparison a field.
    expect(at('A spear for Wenna · better than your club')).toMatchObject({ command: 'buy_item(spear,wenna)',
      priced: { coin: 3, left: 2, versus: 'better than your club' } });
    expect(at('A spear for Bran').priced).toEqual({ coin: 3, left: 2 });
    // What nothing buys is shut, its price and none left said as fields.
    expect(at('Lamp oil')).toMatchObject({ id: 'trade:ware:oil', disabled: 'Not to be bought today',
      priced: { coin: 1, left: 0 } });
    expect(rows.filter(r => r.id !== TradeQuestion.more && r.id !== TradeQuestion.back).at(-1)!.label)
      .toBe('Haggle with Levan');
  });
  it('keeps the trade\'s page through a thing bought, and goes back to the first on Back', () => {
    const focus: Focus = { kind: 'talk', with: 'levan', page: 2, trading: true };
    const op = { id: 'buy_item(spike,p1)', schema: 'buy_item', bindings: { merchant: 'levan' } };
    const campaign = { running: true, offered: () => [op] } as never;
    const conversation = { with: 'levan', since: 0, at: 0, lines: [], asked: [], turned: [],
      untold: { opening: false, exchange: false } };
    const bought = Focusing.after({ focus, conversation, op: op as never, command: op.id,
      event: { elapsed: 1 } as never, moved: false, fought: false, campaign, before: 0, turned: [] });
    expect(bought.focus).toEqual(focus);
    expect(Focusing.turned({ focus, command: { kind: 'trade', open: false }, campaign, turned: [] }).focus)
      .toMatchObject({ trading: false, page: 0 });
  });
});
