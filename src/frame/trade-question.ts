import { ChoicePrice } from '../presentation/choice-price';
import type { Choice } from '../presentation/choice-list';
import { Deals } from '../presentation/deals';
import type { Counter } from '../presentation/trade-model';
import { Words } from '../presentation/words';
import type { Ware } from './wares';

// What is had of someone for coin, as every client draws it (OR-2551): the trade's rows in the order drawn, each with
// what it costs or fetches as a field of its own (Choice.priced: never read again from its words). Buying and selling
// apart, buying first (OR-8628): each a list the engine hints (doc/design/menu-items.md rule 10: "shopkeepers are an
// obvious example"), one menu action item however long, its entries chosen within it, never paged three at a time
// (Levan's counter had run to thirteen pages). Buying: each thing on their counter (a row for each of the company where
// it is bought for one of them, shut where nothing buys it) and the rest of their services (the one haggle over all
// their wares among them, OR-1852); selling: what they would buy of the company's, and what they would buy and cannot
// pay for today, shut. Then the row that turns to the other side, where there is one (Sell… or Buy…, an engine row:
// focus:page:<n>, the talk's page while trading). Back from trading is the talk's own dismiss while it is traded in
// (TalkAsked.dismiss: the page's × in the corner, Escape, the terminal's back; the owner, 17 December: "it should
// always be available … ('back', 'take your leave') without needing a menu item", OR-13456), and a row, the last, only
// where there is nothing open to trade (no row but a shut one), or the aim's gold is in what is to be said beside the
// trade (OR-7352).
// What bears a colour of the Atlas keeps it to the thing itself (the owner, 24 December: "if it's green to talk with
// a trader because of a deal, it should be green to trade with them, and then you should be brought into trade on the
// side appropriate to the deal"): Trade opens on the side whose thing bears the first colour (opens), that thing first
// in its list. Where nothing bears one and both sides have something, which side is asked first (DR-268, OR-9745).
// A row's price (Choice.priced): its coin, and in a trade how many are left, what it is for, how it compares,
// dear, a sale's.
export type Priced = NonNullable<Choice['priced']>;
// refused: why they will not deal with the company, said over the trade's rows (TalkAsked.refused).
export interface Trading { sales: Choice[]; services: Choice[]; wares: Ware[]; short: NonNullable<Counter['short']>;
  refused?: string }
// The list the page's rows hold (rule 10's hint): its id, its words, and the ids of its entries among the rows, which
// every client draws together as one item.
export interface Listed { id: string; label: string; rows: string[] }
// How strongly a thing had here draws the eye: 0 the aim's gold, 1 any other colour, 2 none (TalkQuestion's fold).
export type Drawn = (c: Choice) => number;
interface Side { id: string; ask: string; label: string; turn: string; entries: Choice[] }
export class TradeQuestion {
  static readonly plain = 2;
  static drawn(aspects: readonly string[]): number {
    return !aspects.length ? this.plain : aspects.includes('undertaking') ? 0 : 1;
  }
  private static readonly haggle = 'haggle_wares';
  static readonly buy = 'trade:buy';
  static readonly sell = 'trade:sell';
  static readonly more = 'trade:more';
  static readonly back: Choice = { id: 'talk:back', label: 'Back to talking', tone: 'person', command: 'focus:trade:off' };
  static readonly buying = 'trade:buying';
  static readonly selling = 'trade:selling';
  // The side shown (page: buying first, then selling, round), its entries a list, and the turn to the other side; and
  // what is on the other side (what the turning row is marked by).
  // who: the trader's name, for what they cannot pay for; purse: the company's coin, against which a ware is dear.
  // drawn: how strongly each thing draws the eye; asks: which side is asked first, a row for each; aimed: the aim's
  // gold is in what is to be said beside the trade, so that Back is a row.
  static rows(q: Trading, at: { page: number; who: string; purse: number; drawn?: Drawn; asks?: boolean;
    aimed?: boolean }):
    { rows: Choice[]; page: { at: number; of: number }; hidden: Choice[]; list?: Listed;
      sides?: Record<string, Choice[]> } {
    const sides = this.sides(q, at).filter(x => x.entries.length)
      .map(x => ({ ...x, entries: x.entries.map(c => this.unsaid(c, q.refused)) }));
    const open = sides.some(x => x.entries.some(c => !c.disabled)), back = at.aimed || !open ? [this.back] : [];
    if (!sides.length) { return { rows: back, page: { at: 0, of: 1 }, hidden: [] }; }
    if (at.asks && sides.length > 1) { return { ...this.asked(sides, back), page: { at: 0, of: 1 }, hidden: [] }; }
    const n = ((at.page % sides.length) + sides.length) % sides.length, side = sides[n]!;
    const other = sides.length > 1 ? sides[(n + 1) % sides.length]! : undefined;
    const turn: Choice[] = other ? [{ id: this.more, tone: 'person', command: `focus:page:${(n + 1) % sides.length}`,
      label: other.turn }] : [];
    return { rows: [...side.entries, ...turn, ...back], page: { at: n, of: sides.length },
      hidden: other?.entries ?? [], list: { id: side.id, label: side.label, rows: side.entries.map(c => c.id) } };
  }
  // Why they will not deal is said once, over the rows, and not again on each of them (OR-12464: "The elders will not
  // serve you." had stood over the one row of the elders' trade and on it).
  private static unsaid(c: Choice, refused?: string): Choice {
    return refused && c.disabled === refused ? { ...c, disabled: 'Refused' } : c;
  }
  // Buying or selling, a row for each, marked by what is on that side (sides).
  private static asked(sides: Side[], back: Choice[]): { rows: Choice[]; sides: Record<string, Choice[]> } {
    return { rows: [...sides.map((x, n): Choice => ({ id: x.ask, label: x.turn, tone: 'person',
      command: `focus:page:${n}` })), ...back], sides: Object.fromEntries(sides.map(x => [x.ask, x.entries])) };
  }
  // The two sides, buying first, each with what draws the eye before what does not, else as the counter has it. The
  // haggle over all their wares stands before them, after the aim's own alone: a client draws a long counter four at a
  // time, and it had been the last of five pages, past every sale it would lower (careful-reader-v3-16, P98; OR-13426).
  private static sides(q: Trading, at: { who: string; purse: number; drawn?: Drawn }): Side[] {
    const [haggle, services] = [true, false].map(b => q.services.filter(c => (c.does === this.haggle) === b));
    return [{ id: this.buying, ask: this.buy, label: 'Their wares', turn: 'Buy…',
      entries: this.led([...haggle!, ...q.wares.flatMap(w => this.ware(w, at.purse)), ...services!],
        this.early.bind(this, at.drawn)) },
    { id: this.selling, ask: this.sell, label: 'What they would buy of yours', turn: 'Sell…',
      entries: this.led([...this.allFirst(q.sales).map(c => this.sale(c)), ...q.short.map(x => this.short(x, at.who))],
        at.drawn) }];
  }
  private static early(drawn: Drawn | undefined, c: Choice): number {
    const drawing = drawn?.(c) ?? this.plain;
    return c.does === this.haggle ? Math.min(drawing, 1) : drawing;
  }
  // All that was found, sold at once, before each thing by itself (OR-13283).
  private static allFirst(sales: Choice[]): Choice[] {
    return [...sales.filter(c => c.does === Deals.all), ...sales.filter(c => c.does !== Deals.all)];
  }
  private static led(entries: Choice[], drawn?: Drawn): Choice[] {
    return drawn ? entries.map((c, i) => ({ c, i, w: drawn(c) })).sort((a, b) => a.w - b.w || a.i - b.i).map(x => x.c)
      : entries;
  }
  // The command that takes Trade up: the side whose thing draws the eye most (buying where they draw alike), else the
  // question of which, where both sides have something.
  static opens(q: Trading, drawn: Drawn): string {
    const sides = this.sides(q, { who: '', purse: Infinity });
    const [buying, selling] = sides.map(x => x.entries.map(drawn).reduce((a, b) => Math.min(a, b), this.plain)) as
      [number, number];
    if (selling < buying) { return 'focus:trade:sell'; }
    return buying === this.plain && sides.every(x => x.entries.length) ? 'focus:trade:ask' : 'focus:trade:on';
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
        priced: { coin: w.price, left: w.stock, ...w.use ? { use: w.use } : {} } }];
    }
    const each = !!w.buy.children?.length;
    return (each ? w.buy.children! : [w.buy]).map(k => {
      const versus = k.versus;
      const priced: Priced = { coin: w.price, left: w.stock,
        ...w.use ? { use: w.use } : {}, ...versus ? { versus } : {},
        ...!k.command && w.price > purse ? { dear: true as const } : {} };
      // Its price said once, beside it (OR-9897: a ware that could not be had now read "A torch — 1 coin — 1 coin").
      const label = ChoicePrice.unsaid(each ? `${w.buy!.label} ${k.label}` : k.label, `${w.price} coin`);
      return { ...k, label, priced };
    });
  }
}
