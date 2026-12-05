import type { Choice } from '../presentation/choice-list';
import type { Counter } from '../presentation/trade-model';
import { Words } from '../presentation/words';
import type { Ware } from './wares';
import { Paging } from './paging';

// What is had of someone for coin, as every client draws it (OR-2551): the trade's rows in the order drawn, each with
// what it costs or fetches as a field of its own (Choice.priced: never read again from its words), a page at a time,
// Back last. What they would buy of the company's; what they would buy and cannot pay for today, shut; each thing on
// their counter (a row for each of the company where it is bought for one of them, shut where nothing buys it); the
// rest of their services (the one haggle over all their wares among them, OR-1852). A long counter is paged as the
// place's question is, four at a time (the store at s0 has about forty rows: the painted page had scrolled them, the
// one exception to the four, and the Spectrum had paged them seven at a time in its own frame), three a page and Back
// (four acts), More… an engine row
// (focus:page:<n>, the talk's page while trading) and Back from trading after it, never paged away.
// A row's price (Choice.priced): its coin, and in a trade how many are left, how it compares, dear, a sale's.
export type Priced = NonNullable<Choice['priced']>;
export interface Trading { sales: Choice[]; services: Choice[]; wares: Ware[]; short: NonNullable<Counter['short']> }
export class TradeQuestion {
  static readonly more = 'trade:more';
  static readonly back = 'talk:back';
  // The wares of a page: three, so that with Back the page holds four acts, as everywhere (the owner, 29 November:
  // "I'm sometimes seeing more than 4 options"; 1 December, the Spectrum: "five menu actions on one page, which
  // violates the four": four wares and Back), More… the page turned apart from them, as the place's Something else… is.
  static readonly room = 3;
  // The page's rows, the page it is and how many there are, and what is on the other pages (what More… is marked by).
  // who: the trader's name, for what they cannot pay for; purse: the company's coin, against which a ware is dear.
  static rows(q: Trading, at: { page: number; who: string; purse: number }):
    { rows: Choice[]; page: { at: number; of: number }; hidden: Choice[] } {
    const all = [...q.sales.map(c => this.sale(c)), ...q.short.map(x => this.short(x, at.who)),
      ...q.wares.flatMap(w => this.ware(w, at.purse)), ...q.services];
    const paged = Paging.of(all, this.room, at.page, { apart: true });
    const more: Choice[] = paged.pages > 1 ? [{ id: this.more, tone: 'person', command: `focus:page:${paged.at + 1}`,
      label: paged.at + 1 < paged.pages ? 'More…' : 'Back to the first', note: `${paged.at + 1} of ${paged.pages}` }] : [];
    return { rows: [...paged.shown, ...more, { id: this.back, label: 'Back', tone: 'person', command: 'focus:trade:off' }],
      page: { at: paged.at, of: paged.pages }, hidden: all.filter(c => !paged.shown.includes(c)) };
  }
  // A sale: what it fetches.
  private static sale(c: Choice): Choice {
    return c.priced ? { ...c, priced: { ...c.priced, fetches: true } } : c;
  }
  // What they would buy and cannot pay for now: shut, and why (see TradeModel.short).
  private static short(x: { name: string; pays: number }, who: string): Choice {
    return { id: `trade:short:${x.name}`, label: `Sell ${x.name.charAt(0).toLowerCase()}${x.name.slice(1)}`,
      tone: 'person', disabled: `${Words.short(who)} has not the coin for it today`,
      priced: { coin: x.pays, fetches: true } };
  }
  // A thing on the counter: a row where it can be bought (one for each of the company that could take it, where it is
  // bought for one of them), in the act's own words as every client says it ("A torch", "A spear for Wenna"), its
  // price, how many are left and how it compares; a shut one, named for what it is, where nothing buys it.
  private static ware(w: Ware, purse: number): Choice[] {
    const name = Words.upper(w.name);
    if (!w.buy) {
      return [{ id: `trade:ware:${w.kind}`, label: name, tone: 'person', disabled: 'Not to be bought today',
        priced: { coin: w.price, left: w.stock }, ...w.use ? { note: w.use } : {} }];
    }
    const each = !!w.buy.children?.length;
    return (each ? w.buy.children! : [w.buy]).map(k => {
      const versus = / · ((?:better|worse|as good) (?:than|as) your .+)$/.exec(k.label)?.[1];
      const priced: Priced = { coin: w.price, left: w.stock, ...versus ? { versus } : {},
        ...!k.command && w.price > purse ? { dear: true as const } : {} };
      return { ...k, label: each ? `${w.buy!.label} ${k.label}` : k.label, priced,
        ...w.use && !k.note ? { note: w.use } : {} };
    });
  }
}
