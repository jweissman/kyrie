import { Attending } from '../presentation/attending';
import type { Choice } from '../presentation/choice-list';
import { Emphasis } from '../presentation/emphasis';
import type { Leaf } from '../presentation/fold';
import { TalkFocus } from '../presentation/talk-focus';
import { Paging } from './paging';

interface Asks<T> { said: T[]; later: T[]; spent: boolean; trade: T[]; promised?: T[] | undefined }
export interface Ordered { order: (Choice | 'trade')[]; own: Choice[] }
export interface Shown<T> { shown: T[]; at: number; pages: number; own?: true }
// What can be said in a talk, in its order, a page at a time (TalkQuestion).
export class TalkPages {
  // The few that lead, each once: what somebody was turned to for, then the rest in their order; and what lowers a
  // trader's prices (Knowing.cheaper) before what is sold of theirs among them.
  static salient(few: Choice[], { sought, care, cheaper }: Record<'sought' | 'care' | 'cheaper', Choice[]>): Choice[] {
    const sold = [...sought, ...care].some(Attending.ware);
    const lower = sold ? few.filter(c => cheaper.some(x => x.id === c.id)) : [];
    return [...new Set([...lower, ...sought, ...TalkFocus.told(few)])];
  }
  // What Trade bears a colour with stands among the few that bear one, their care first of all, and what lowers their
  // prices before it (Knowing.cheaper).
  private static fronted(salient: Choice[], { care, cheaper }: { care: Choice[]; cheaper: Choice[] },
    bearing: (c: Choice) => boolean): (Choice | 'trade')[] {
    const [coloured, plain] = [true, false].map(b => salient.filter(c => !care.includes(c)
      && (bearing(c) || cheaper.some(x => x.id === c.id)) === b));
    return [...care, ...coloured!, 'trade', ...plain!];
  }
  // The rest of an earlier answer (SpeechOwed.past): after what has not been asked, before what only says itself again.
  private static after(past: Choice[], asked: string[], asks: (Choice | 'trade')[]): (Choice | 'trade')[] {
    const at = asks.findLastIndex(c => c === 'trade' || !this.spent(asked, c)) + 1;
    return [...asks.slice(0, at), ...past, ...asks.slice(at)];
  }
  // A reply put already, or asked again.
  static spent(asked: string[], c: Choice): boolean { return asked.includes(c.id) || !!c.again; }
  // Every colour the talk bears on its first page where it can be: one past the page's More… takes the place of the
  // last plain row before it, never what pays (s0's gold-follower at Finnan's, rl1fix-1205: the bounty and his plain
  // question about the matter on the page, the blue question of who drew the map past it, his talk's row blue at the
  // place). A colour already on the page leaves the order as it was (the rats the notice sent the company to Holgar
  // about, plain, before the first of his blue questions).
  static hues(leaves: readonly Leaf[] | undefined): string[] {
    return Emphasis.ranked((leaves ?? []).flatMap(l => l.witnesses.flatMap(w => w.aspects)), true);
  }
  private static spread<T>(order: readonly T[], room: number, hues: (c: T) => string[], kept: (c: T) => boolean): T[] {
    if (order.length <= room) { return [...order]; }
    const first = Math.max(1, room - 1), head = order.slice(0, first), tail = order.slice(first);
    const shown = new Set(head.flatMap(hues));
    for (const t of [...tail]) {
      const hue = hues(t);
      if (!hue.length || hue.some(h => shown.has(h))) { continue; }
      const back = head.map((c, n) => ({ c, n })).reverse().filter(x => typeof x.c === 'object' && !kept(x.c));
      // The last plain row gives its place; else the last whose every colour another of the page bears.
      const i = (back.find(x => !hues(x.c).length) ?? back.find(x => x.n > 0
        && hues(x.c).every(h => head.some(y => y !== x.c && hues(y).includes(h)))))?.n;
      if (i === undefined) { break; }
      const out = head[i]!;
      head[i] = t; tail.splice(tail.indexOf(t), 1, out); hue.forEach(h => shown.add(h));
    }
    return [...head, ...tail];
  }
  // What can be said, Trade on its first page wherever more than a page of it is a shopkeeper's (OR-12758): in the
  // place of the last there that bears no colour, else of the last whose every colour another of the page bears; never
  // of care, nor of what pays, nor of what an aim sent them to ask (weighty: that gives way to a colour alone, spread).
  // Where none gives way (Threads: no colour is past a plain row), it is first of the page after; and where what the
  // company lacks is there to be bought (sold), that stands for it. A reader who had bought at Ziven's counter turned
  // four pages to find it again.
  static stood(asks: (Choice | 'trade')[], tail: 'trade'[], { room, hues, kept, weighty, shop, sold }: {
    room: number; shop: boolean; sold: Choice[]; weighty?: string[] | undefined; hues: (c: Choice | 'trade') => string[];
    kept: (c: Choice | 'trade') => boolean }): (Choice | 'trade')[] {
    const order = [...this.spread(asks, room, hues, kept), ...tail], n = Math.max(1, room - 1);
    const first = order.slice(0, n), others = first.map(c => first.filter(x => x !== c).flatMap(hues));
    if (!shop || order.length <= room || first.some(c => c === 'trade' || sold.includes(c))) { return order; }
    const free = first.filter(c => !kept(c) && !(c !== 'trade' && TalkFocus.weighty(c, weighty))).reverse();
    const out = free.find(c => !hues(c).length)
      ?? free.find(c => hues(c).every(h => others[first.indexOf(c)]!.includes(h)));
    return [...first.filter(c => c !== out), 'trade', ...out ? [out] : [], ...order.slice(n).filter(c => c !== 'trade')];
  }
  // The company's own words (TalkFocus.own) under one row where the talk has no room for them all, in the place of the
  // last of them: after all there is to ask, and before what was asked already. A keeper's first talk had run to five
  // pages, with a rotten door-bar and a jest between the questions (OR-13406).
  static readonly own: Choice = { id: 'talk:own', label: 'Something of your own…', tone: 'person',
    command: 'focus:ask:talk:own' };
  // But what lowers a trader's prices, which stands before Trade (Knowing.cheaper).
  private static folded(order: (Choice | 'trade')[], room: number, asked: string[], cheaper: Choice[]): Ordered {
    const own = order.filter((c): c is Choice => TalkFocus.own(c) && !this.spent(asked, c)
      && !cheaper.some(x => x.id === (c as Choice).id));
    if (own.length < 2 || order.length <= room) { return { order, own: [] }; }
    return { order: order.flatMap(c => c === own.at(-1) ? [this.own] : own.includes(c as Choice) ? [] : [c]), own };
  }
  // All there is to say to them, in its order: Trade after the few where it leads, among them where it bears a colour.
  static ordered(said: Record<'salient' | 'more' | 'past' | 'care' | 'cheaper', Choice[]>,
    how: { asked: string[]; room: number; leads: boolean; bears: boolean; bearing: (c: Choice) => boolean }): Ordered {
    const { salient, more, past } = said, { asked, room } = how;
    const asks = how.leads && how.bears ? [...this.fronted(salient, said, how.bearing), ...more]
      : [...salient, ...how.leads ? ['trade' as const] : [], ...more];
    return this.folded(TalkFocus.unforced(this.after(past, asked, asks), room, asked), room, asked, said.cheaper);
  }
  // The rows left beside the answers they wait on (room), the rest waiting with them: the care they were turned to for
  // (sought); what a colour promised, the aim's gold before any other; else what the company needs of them; else what
  // the talk leads with (TalkWeight.leading: back from below, a trader asked what the company had wanted there, and
  // what she had kept to herself was on the second page of three). None of these, the page is the answers' own.
  static promised(said: (Choice | 'trade')[], [sought, care]: [Choice[], Choice[]], { hues, leading = [], room }: {
    hues: (c: Choice | 'trade') => string[]; leading?: string[] | undefined; room: number }): (Choice | 'trade')[] {
    const led = said.filter(c => c !== 'trade' && !!c.command && leading.includes(c.command));
    const hued = said.filter(c => hues(c).length), aimed = hued.filter(c => hues(c).includes('undertaking'));
    const first = [...sought, ...aimed, ...hued, ...care, ...led];
    return first.length ? [...new Set([...first, ...said])].slice(0, room) : [];
  }
  // What gives its place to nothing: their care, and what pays.
  static kept(care: Choice[], paying: string[] | undefined, c: Choice | 'trade'): boolean {
    return c !== 'trade' && (care.includes(c) || TalkFocus.kept(c, paying ?? []));
  }
  // The page shown: spent, with nothing new in it (rested); or beside an answer owed (waits), what is promised alone;
  // else as many as there is room for. lead: asking them to go on stands over the first.
  // Beside an answer owed with nothing that leads, the rows it leaves but one are the first of what else there is to
  // say, and the last is the turn to the rest.
  // own: the company's own words, where the row they are under is pressed: four of them, and the rest once one of
  // those is said.
  static of<T>(at: { page: number; room: number; lead: number }, asks: Asks<T>, own?: T[]): Shown<T> {
    if (own?.length) { return { shown: own.slice(0, 4), at: at.page, pages: 1, own: true }; }
    if (asks.spent) { return this.rested(asks.later, at.room, at.page, this.beside(asks, at.room)); }
    if (asks.promised) {
      return asks.promised.length ? { shown: asks.promised, at: 0, pages: 1 }
        : this.rested(asks.later, 3, at.page, asks.said.slice(0, at.room - 1));
    }
    return Paging.of(asks.said, at.room + at.lead, at.page, { lead: at.lead });
  }
  // What stands by the leave of a talk with nothing new in it: a shopkeeper's Trade; and, where there is a row for it,
  // what would have a last page to itself (a priestess's Trade, once she had been asked everything: OR-13406).
  private static beside<T>({ later, trade }: Asks<T>, room: number): T[] {
    const rest = later.filter(c => !trade.includes(c)), per = Math.max(1, room - 1);
    return rest.length > per && rest.length % per === 1 && trade.length < room - 2 ? [...trade, rest.at(-1)!] : trade;
  }
  // A talk with nothing new in it: its first page the leave alone, what can be asked again on the pages after.
  // lead: what stands on that first page all the same, and on none after (a shopkeeper's Trade).
  private static rested<T>(order: T[], room: number, page: number, lead: T[] = []): Shown<T> {
    // A page of what can be asked again keeps a row for the turn on (Ask again…), the leave the fourth.
    const rest = order.filter(c => !lead.includes(c)), per = Math.max(1, room - 1);
    const pages = 1 + Math.ceil(rest.length / per), at = ((page % pages) + pages) % pages;
    return { shown: at ? rest.slice((at - 1) * per, at * per) : lead, at, pages };
  }
}
