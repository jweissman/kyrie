import { Services } from '../record';
import { RegionIds } from '../region-ids';
import type { Choice } from './choice-list';

// What is said in a conversation, as attention holds it (the owner, 5 November: an innkeeper had stood with
// twenty-five things to talk about at once): an answer owed first; then three things to say at most, the salient ones
// (what the page leads this person with, what an aim of the company's asks of them, what the last answer opened, then
// what has not been asked, as the author
// ordered it); the rest a touch away, not yet asked before those that have been; and what is had of them for coin or
// work (a bed, care, a song for supper, a lesson, a sale) set apart for trading, not among what is said.
export class TalkFocus {
  // The rows of a talk's page, the answers they wait for counted among them (doc/design/menu-items.md, rule 2).
  static readonly rows = 4;
  static readonly most = 3;
  static readonly flat = 3;
  // The kinds of act had of someone for coin or work (Choice.does, never the command's words).
  static readonly services = Services.names;
  // A bed had of someone, of the kinds above (Choice.does).
  static readonly lodging: ReadonlySet<string> = new Set(['take_lodging', 'take_lodging_guest',
    'take_lodging_on_word', 'take_lodging_owed']);
  // Never a compound act (the owner, 17 November): "Ask › about the mill" is one act, drawn as one simple row with the
  // words of both, and an act that opens others is none of them but its parts.
  // A part with words of its own standing alone (Choice.alone: "Buy a torch for Wenna · 1 coin") says those, the
  // engine's one wording for every client (OR-8678: the store had said "Buy: A torch — 1 coin", the runner the other).
  static simple(replies: Choice[]): Choice[] {
    return replies.flatMap(c => !c.children?.length ? [c]
      : TalkFocus.simple(c.children.map(k => ({ ...k, label: k.alone ?? TalkFocus.composed(c.label, k.label) }))));
  }
  private static composed(parent: string, child: string): string {
    return /^(for|to|with|of|about|by)\b/i.test(child) ? `${parent} ${child}` : `${parent}: ${child}`;
  }
  // An order given to someone who has joined is not something to say to them: it stands on their sheet (the company's
  // own acts), and a topic is not displaced by it (the owner's forty-step play, 17 November: "Ask them to stay here"
  // had taken a conversation's second place).
  static readonly orders = new Set(['hold_here']);
  // A word by the way (bonds.kyr's words that warm: DR-522), by what it is (Choice.does). One is heard in a day, so
  // one stands in a talk at most: the likeliest to land (Choice.looks). It never takes the place of a thing to ask,
  // never makes a page fold, and lengthens a fold only where it is likely.
  static readonly asides = Services.asides;
  private static readonly lands = ['sure', 'likely', 'an even chance', 'unlikely', 'beyond you'];
  static aside(this: void, c: Choice | 'trade'): boolean { return c !== 'trade' && TalkFocus.asides.has(c.does ?? ''); }
  static favoured(this: void, c: Choice | 'trade'): boolean {
    return c !== 'trade' && TalkFocus.aside(c) && (c.looks === 'sure' || c.looks === 'likely');
  }
  // What the company has to say or do of its own (Services.own), and a word by the way: after all there is to ask, and
  // under one row of a talk that has no room for them (TalkPages.folded, OR-13406).
  static own(this: void, c: Choice | 'trade'): c is Choice {
    return c !== 'trade' && (TalkFocus.aside(c) || Services.own.has(RegionIds.bare(c.does ?? '')));
  }
  private static landing(c: Choice): number { return TalkFocus.lands.indexOf(c.looks ?? 'beyond you'); }
  private static byTheWay(fresh: Choice[]): { favoured: Choice[]; rest: Choice[] } {
    const words = fresh.filter(TalkFocus.aside).sort((a, b) => TalkFocus.landing(a) - TalkFocus.landing(b));
    return { favoured: words.filter(TalkFocus.favoured), rest: words.filter(c => !TalkFocus.favoured(c)) };
  }
  // A talk's rows in their order, with the one word that stands, if any (room: the rows beside the leave). While
  // there is something to ask, a likely word takes a row left free, or goes within a fold already there; an unlikely
  // one waits. With everything asked it goes with the things asked again, a page past the leave. With nothing ever to
  // ask (a deed done, a counter) it stands on the page. After a wagoner was helped, the leave alone had grown a
  // second page for three words, and a boy's talk of two pages was four (the photographs of 28 December).
  static unforced(order: (Choice | 'trade')[], room: number, asked: readonly string[]): (Choice | 'trade')[] {
    const words = order.filter((c): c is Choice => TalkFocus.aside(c));
    const one = [...words].sort((a, b) => TalkFocus.landing(a) - TalkFocus.landing(b))[0];
    if (!one) { return order; }
    const plain = order.filter(c => !TalkFocus.aside(c)), free = room - plain.length;
    const said = plain.filter((c): c is Choice => c !== 'trade');
    const done = said.length > 0 && said.every(c => asked.includes(c.id) || !!c.again);
    const stands = done || (TalkFocus.favoured(one) ? free !== 0 : free > 0 && !said.length);
    return order.filter(c => !TalkFocus.aside(c) || (stands && c === one));
  }
  static of(all: Choice[],
    at: { led?: string; cheaper?: readonly Choice[]; marked?: string[]; heard?: string[]; asked: string[];
      weighty?: string[]; paying?: string[]; coloured?: string[]; leading?: string[] }) {
    const replies = TalkFocus.simple(all).filter(c => !TalkFocus.orders.has(c.does ?? ''));
    const answers = replies.filter(c => c.answer);
    // A lesson of an author's for coin is among them, where they have anything else to be had: the healer's in reading
    // the woods had stood among what is asked of her (OR-13406).
    const had = replies.filter(c => !c.answer && TalkFocus.service(c));
    const services = had.length ? replies.filter(c => had.includes(c) || (!c.answer && !!c.lesson && !!c.costs)) : had;
    // (What is told of the lands beyond is one question already, the engine's: NewsFold.)
    const said = replies.filter(c => !c.answer && !services.includes(c));
    // What is refused (a try spent, a way barred: "Orsik will not serve you") goes with what was asked: it had held a
    // conversation's second place beside topics that could be taken (the owner's play, 17 November).
    const spent = said.filter(c => at.asked.includes(c.id) || !!c.again || !!c.disabled);
    const unsaid = said.filter(c => !spent.includes(c)), words = TalkFocus.byTheWay(unsaid);
    // What lowers their prices (Knowing.cheaper) is said before Trade, the company's own words or not.
    const lowers = new Set(at.cheaper?.map(c => c.id));
    const own = unsaid.filter(c => TalkFocus.own(c) && !TalkFocus.aside(c) && c.command !== at.led
      && !lowers.has(c.id));
    const fresh = unsaid.filter(c => !TalkFocus.aside(c) && !own.includes(c)), heard = new Set(at.heard ?? []);
    // What they wait to be answered, first of all (OR-12933). What pays the company next: someone marked as having
    // something for it says what (see Owed). Then its journey told, which they have asked for, or asked to be told of
    // (bonds.kyr's tell_outing).
    const led = [...fresh.filter(c => c.awaited), ...fresh.filter(c => TalkFocus.pays(c, at.paying)),
      ...fresh.filter(c => TalkFocus.tells(c)),
      ...at.led ? fresh.filter(c => c.command === at.led || c.id === at.led
        || !!c.children?.some(k => k.command === at.led)) : [],
      // What they kept to themselves till the company had been below, then who would come along (TalkWeight, OR-13406).
      ...(at.leading ?? []).flatMap(id => fresh.filter(c => c.command === id)), ...fresh.filter(c => lowers.has(c.id)),
    // What the glance found in them, that their likeness is drawn for (see Promoted.inside): never under the fold.
    ...fresh.filter(c => !!at.marked?.some(m => c.command === m || !!c.children?.some(k => k.command === m))),
    ...fresh.filter(c => TalkFocus.weighty(c, at.weighty))].filter((c, i, all) => all.indexOf(c) === i);
    // New since the last thing said: not offered then (a group, if none of what it holds was).
    const opened = at.heard ? fresh.filter(c => !heard.has(c.id) && !c.children?.some(k => heard.has(k.id))
      && !led.includes(c)) : [];
    // What bears a colour of the Atlas (TalkQuestion's fold) before what bears none: a blue question had stood on the
    // talk's second page behind a plain one, its talk's row blue at the place (thread-1130).
    // But news of whatever they have heard (Choice.news) comes after what else there is to say: what the town's
    // people tell of the country round (AdventureHearsay) had put the old folk's hall under the fold.
    const marks = TalkFocus.marked.bind(TalkFocus, new Set(at.coloured ?? []));
    const others = fresh.filter(c => !led.includes(c) && !opened.includes(c))
      .sort((a, b) => Number(!!a.news) - Number(!!b.news));
    const ranked = [...led, ...opened.filter(marks), ...others.filter(marks), ...opened.filter(c => !marks(c)),
      ...others.filter(c => !marks(c))];
    // A short list is shown whole, one flat list of what can be said; only a long one keeps its few and a fold (the
    // owner, 15 November: no cluster to open to find the rest; hearsay is one question, NewsFold, so lists are short).
    const most = Math.max(1, TalkFocus.most - (answers.length ? 1 : 0));
    const room = ranked.length <= TalkFocus.flat ? ranked.length : most;
    // What the last answer opened is among the few, but in its written place, after what is led: put first, it had
    // moved every other topic down after each question (round 6, the register's FH-16).
    // And what bears a colour stands with what is led, before the rest in their written place, so that a page cut
    // short keeps it.
    const few = ranked.slice(0, room), front = few.filter(c => led.includes(c));
    const marked = few.filter(c => !led.includes(c) && marks(c));
    const rest = fresh.filter(c => few.includes(c) && !front.includes(c) && !marked.includes(c));
    const salient = [...front, ...TalkFocus.stood([...marked, ...rest], at.heard)];
    // The words by the way after all there is to ask, and before what was asked already.
    const more = [...ranked.slice(room), ...own, ...words.favoured, ...words.rest, ...spent];
    return { answers, salient, more, services, opened: new Set(opened.map(c => c.id)) };
  }
  // Under what is led now, what stood on the page before keeps the order it stood in (heard, as it was drawn), each in
  // one of the places they hold now, whatever led there then and leads no more (OR-10866: "Help him" over "Leave him to
  // it", and after a question between, under it, nothing about either changed; careful-reader-v3-8, P98 and P99).
  private static stood(rows: Choice[], heard: readonly string[] = []): Choice[] {
    const were = [...new Set(heard.flatMap(id => rows.find(c => c.id === id) ?? []))], stood = new Set(were);
    return rows.map(c => stood.has(c) ? were.shift()! : c);
  }
  // A trader's services parted: what the company carries that they would buy, first, and the rest (a bed, care): below
  // six wares and the fold, the sale a trader had promised ("bring me what the old folk buried") was not found for an
  // hour (round 5).
  static parted(services: Choice[]): { sales: Choice[]; rest: Choice[] } {
    // By what is done (sell, sell_valuable, sell_ware), not by the words; a treasure shown to a dealer without the coin
    // for it (appraise, appraise_beyond) is among them, where its sale will be (UI-13).
    const sales = services.filter(c => !!c.does && /^(sell|appraise)(_|$)/.test(c.does));
    return { sales, rest: services.filter(c => !sales.includes(c)) };
  }
  // Whether it bears a colour of the Atlas, by the ids of what does (itself, or a row it holds); or tells of a
  // journey, which stands with them.
  static marked(coloured: ReadonlySet<string>, c: Choice): boolean {
    return coloured.has(c.id) || TalkFocus.tells(c) || !!c.children?.some(k => coloured.has(k.id));
  }
  // Whether saying it pays the company (see Owed).
  static pays(c: Choice, paying?: string[]): boolean {
    return !!c.command && !!paying?.includes(c.command.replace(/\(.*$/, ''));
  }
  // Whether it tells of the company's own journey (OR-12377): on the third page of what could be said to a keeper
  // who had just asked, it had been no answer.
  static tells(c: Choice): boolean { return c.does === 'tell_outing'; }
  // With that first, whatever else is to be said, a riddle of theirs still to be answered among it.
  static told(all: Choice[]): Choice[] { return [true, false].flatMap(t => all.filter(c => TalkFocus.tells(c) === t)); }
  // What gives its place on the first page to no colour, an answer they wait for among it.
  static kept(c: Choice, paying?: string[]): boolean {
    return !!c.awaited || TalkFocus.tells(c) || TalkFocus.pays(c, paying);
  }
  // What the company has come to say or to settle with them, before what they might tell it (see TalkWeight): news it
  // brings (the rats' report to Beak, fifth under Something else in the second fresh playtest of 7 November), the debt
  // paid, asking someone to come along, being told where something is; and taking on one looking for work. By what
  // saying it does, never by its words: "Tell …" and "Pay …" had been read off the labels (M21's PL-15).
  static weighty(c: Choice, weighty: readonly string[] = []): boolean {
    return c.does === 'recruit' || weighty.includes(c.command ?? '') || !!c.children?.some(k => weighty.includes(k.command ?? ''));
  }
  // Had of them for coin or work: by what it does, or a group of such (a lesson in each skill).
  private static service(c: Choice): boolean {
    return TalkFocus.services.has(c.does ?? '') || (!!c.children?.length && c.children.every(k => TalkFocus.service(k)));
  }
}
