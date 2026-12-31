import { describe, expect, it } from 'bun:test';
import type { Choice } from '../../src/presentation/choice-list';
import type { Ware } from '../../src/frame/wares';
import { TradeQuestion, type Trading } from '../../src/frame/trade-question';
import { Focusing, type Focus } from '../../src/session/focus';

// Trade's question is the engine's, whole (OR-2551): every row of it in its order, each price a field of its row
// (never read again from its words), what cannot be bought or sold today a shut row of it. Buying and selling apart,
// buying first (OR-8628), each side a list the engine hints, one item among the page's four however long
// (doc/design/menu-items.md rule 10: Levan's counter had run to thirteen pages of three), the turn to the other side
// its own row, and going back the talk's dismiss, never a row but where the aim's gold is there (OR-13456), so that
// every client draws the same rows and none pages a store or reads a price for itself. Setting-independent: a counter
// of its own, no world.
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
      { id: 's:wenna', label: 'for Wenna · better than your club', tone: 'person', command: 'buy_item(spear,wenna)',
        versus: 'better than your club' },
      { id: 's:bran', label: 'for Bran', tone: 'person', command: 'buy_item(spear,bran)' }] });
    const rest = Array.from({ length: spikes }, (_, i) => Counter.buy(`A spike ${i + 1}`, 1));
    const wares: Ware[] = [{ name: 'torch', price: 1, stock: 8, kind: 'torch', buy: torch },
      { name: 'plate mail', price: 100, stock: 1, kind: 'plate', buy: plate },
      { name: 'spear', price: 3, stock: 2, kind: 'spear', buy: spear },
      ...rest.map((r, i) => ({ name: `spike ${i + 1}`, price: 1, stock: 2, kind: `spike${i}`, buy: r })),
      { name: 'lamp oil', price: 1, stock: 0, kind: 'oil' }];
    const haggle: Choice = { id: 'levan/0:Haggle', label: 'Haggle with Levan', tone: 'person', command: 'haggle_wares(levan)',
      does: 'haggle_wares' };
    return { sales: [sell], services: [haggle], wares, short: [{ name: 'A string of rings', pays: 30 }] };
  }
  static page(page: number, spikes?: number) {
    return TradeQuestion.rows(Counter.trading(spikes), { page, who: 'Levan, the chandler', purse: 12 });
  }
}

describe('trade\'s question', () => {
  it('lists a long counter as one item, buying first, the turn to selling its own row, and Back none', () => {
    const first = Counter.page(0), second = Counter.page(1);
    // Buying: every ware and service at once, one list (rule 10), never three a page; Sell… after it.
    expect(first.page).toEqual({ at: 0, of: 2 });
    const entries = first.rows.slice(0, -1);
    expect(entries.length).toBe(1 + 1 + 1 + 10 + 1 + 1);
    // The haggle over all of them first: it had been last, past every sale that it lowers (OR-13426).
    expect(entries.map(r => r.label).slice(0, 3)).toEqual(['Haggle with Levan', 'A torch', 'Plate mail']);
    expect(first.list).toEqual({ id: TradeQuestion.buying, label: 'Their wares', rows: entries.map(r => r.id) });
    expect(first.rows.at(-1)).toMatchObject({ id: TradeQuestion.more, command: 'focus:page:1', label: 'Sell…' });
    // Two items on the page: the list and the turn.
    expect(1 + first.rows.filter(r => !first.list!.rows.includes(r.id)).length).toBe(2);
    // Selling: what they would buy of the company's, and what they cannot pay for; Buy… back to the first side.
    expect(second.list).toMatchObject({ id: TradeQuestion.selling, rows: second.rows.slice(0, -1).map(r => r.id) });
    expect(second.rows.map(r => r.label)).toEqual(['Sell a battleaxe', 'Sell a string of rings', 'Buy…']);
    expect(second.rows.at(-1)).toMatchObject({ command: 'focus:page:0' });
    const ids = [...first.rows, ...second.rows].map(r => r.id)
      .filter(id => id !== TradeQuestion.more);
    expect(new Set(ids).size).toBe(ids.length);
    // Round to the first: no side is lost by turning past the last.
    expect(Counter.page(2).rows.map(r => r.id)).toEqual(first.rows.map(r => r.id));
  });
  it('keeps a counter with nothing to sell to one side, with no turn', () => {
    const t = Counter.trading(0);
    const one = TradeQuestion.rows({ ...t, wares: t.wares.slice(0, 1), sales: [], short: [] },
      { page: 0, who: 'Levan', purse: 12 });
    expect(one.rows.map(r => r.label)).toEqual(['Haggle with Levan', 'A torch']);
    expect(one.page).toEqual({ at: 0, of: 1 });
    expect(one.rows.some(r => r.id === TradeQuestion.more)).toBe(false);
  });
  // The debt's coin in hand at the creditor's counter, "Pay your debt" gold in the talk behind the trade (OR-7352).
  it('goes back by a row only where the aim\'s gold is in what is to be said, or nothing is open to trade', () => {
    const at = { page: 0, who: 'Levan', purse: 12 }, t = Counter.trading();
    const none = { sales: [], services: [], wares: [], short: [] };
    const last = (q: Trading, aimed: boolean, asks = false) =>
      TradeQuestion.rows(q, { ...at, aimed, asks }).rows.at(-1);
    // The elders of a village who will not serve a stranger: their one bed shut, and no other row to press.
    const refused = { ...none, services: [{ id: 'bed', label: 'Take a bed', tone: 'person' as const,
      disabled: 'You are not known here' }] };
    const back = [last(t, true), last(t, true, true), last(none, false), last(refused, false)];
    expect(back).toEqual(Array(4).fill(TradeQuestion.back));
    expect([last(t, false)?.id, last(t, false, true)?.id]).toEqual([TradeQuestion.more, TradeQuestion.sell]);
  });
  it('orders the haggle over them, the wares, then the sales and what cannot be paid for, each price its row\'s own', () => {
    const rows = [0, 1].flatMap(n => Counter.page(n).rows);
    const at = (label: string) => rows.find(r => r.label === label)!;
    expect(rows[1]).toMatchObject({ label: 'A torch', priced: { coin: 1, left: 8 } });
    expect(at('Sell a battleaxe')).toMatchObject({ priced: { coin: 2, fetches: true } });
    expect(at('Sell a string of rings')).toMatchObject({ id: 'trade:short:A string of rings',
      disabled: 'Levan has not the coin for it today', priced: { coin: 30, fetches: true } });
    expect(at('Sell a string of rings').command).toBeUndefined();
    expect(at('A torch')).toMatchObject({ command: 'buy_item(A torch,p1)', priced: { coin: 1, left: 8 } });
    // Beyond the purse, dear, by the purse and the price (no words read).
    expect(at('Plate mail').priced).toEqual({ coin: 100, left: 1, dear: true });
    // A ware two of the company could have is one row, which asks whom it is for: a row for each in the act's own
    // words, its comparison a field.
    expect(at('A spear…')).toMatchObject({ command: 'focus:ask:trade:spear', priced: { coin: 3, left: 2 } });
    const whom = TradeQuestion.rows(Counter.trading(), { page: 0, who: 'Levan', purse: 12, whom: 'spear' }).rows;
    expect(whom).toMatchObject([{ label: 'A spear for Wenna · better than your club', command: 'buy_item(spear,wenna)',
      priced: { coin: 3, left: 2, versus: 'better than your club' } }, { label: 'A spear for Bran', priced: { coin: 3, left: 2 } }]);
    // What nothing buys is shut, its price and none left said as fields.
    expect(at('Lamp oil')).toMatchObject({ id: 'trade:ware:oil', disabled: 'Not to be bought today',
      priced: { coin: 1, left: 0 } });
    // After the aim's own ware alone, whatever else there bears a colour (OR-13426).
    const drawn = (c: Choice) => c.label === 'Plate mail' ? 0 : c.label === 'A torch' ? 1 : TradeQuestion.plain;
    const led = TradeQuestion.rows(Counter.trading(), { page: 0, who: 'Levan', purse: 12, drawn }).rows;
    expect(led.slice(0, 3).map(r => r.label)).toEqual(['Plate mail', 'Haggle with Levan', 'A torch']);
    // And the aim's own where it is bought for one of them: the row that asks is led with, and bears what is in it.
    const bran = TradeQuestion.rows(Counter.trading(), { page: 0, who: 'Levan', purse: 12,
      drawn: c => c.label === 'for Bran' ? 0 : TradeQuestion.plain });
    expect(bran.rows[0]!.label).toBe('A spear…');
    expect(bran.sides![bran.rows[0]!.id]!.map(c => c.label)).toContain('for Bran');
  });
  it('keeps the trade\'s page through a thing bought, and goes back to the first on Back', () => {
    const focus: Focus = { kind: 'talk', with: 'levan', page: 2, trading: true };
    const op = { id: 'buy_item(spike,p1)', schema: 'buy_item', bindings: { merchant: 'levan' } };
    const campaign = { running: true, offered: () => [op], changed: () => ({ changes: [] }) } as never;
    const conversation = { with: 'levan', since: 0, at: 0, lines: [], asked: [], turned: [],
      untold: { opening: false, exchange: false } };
    const bought = Focusing.after({ focus, conversation, op: op as never, command: op.id,
      event: { elapsed: 1 } as never, moved: false, fought: false, campaign, before: 0, turned: [] });
    expect(bought.focus).toEqual(focus);
    expect(Focusing.turned({ focus, command: { kind: 'trade', open: false }, campaign, turned: [] }).focus)
      .toMatchObject({ trading: false, page: 0 });
    // Whom a thing is for, asked on the same page of it, and let go by anything done.
    const asked = Focusing.turned({ focus, command: Focusing.parse('focus:ask:trade:spear')!, campaign, turned: [] }).focus;
    expect(asked).toEqual({ ...focus, whom: 'spear' });
    expect(Focusing.unarmed(asked)).toEqual(focus);
  });
});
