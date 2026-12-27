import type { Choice } from '../presentation/choice-list';
import { Attending, type Talk } from '../presentation/attending';
import { SceneModel } from '../presentation/scene';
import { TalkFocus } from '../presentation/talk-focus';
import type { Counter } from '../presentation/trade-model';
import type { Frame } from '../creation/protocol';
import { Fold, type Leaf } from '../presentation/fold';
import { Attest } from '../presentation/attest';
import { Emphasis } from '../presentation/emphasis';
import type { Focus, Conversation } from '../session/focus';
import { Wares, type Ware } from './wares';
import { TradeQuestion, type Drawn, type Listed, type Trading } from './trade-question';
import { Paging } from './paging';
import { TradeUse } from './trade-use';
import type { TalkLine } from './talk-lines';
import type { Menu } from './menu-model';
import type { CampaignView } from '../campaign-view';
import { PlayerFrame } from '../presentation/player-frame';
import { RefusalReading } from '../presentation/refusal-reading';
import { SpeechOwed } from '../presentation/speech-owed';
import type { PlaceAsked } from './place-question';
import type { Depth } from './row-depth';
import type { Books, SheetNode } from './sheet-tree';
import type { OpeningAsked } from './opening-question';
import type { MenuMarks, Resting } from './menu-tree';
import type { WayNode } from './place-ways';
import type { ToldPart } from './scene-told';
import type { ViewName } from '../presentation/screen-views';
import type { Lens } from '../presentation/glance-types';
import type { LensAsked } from './lens-question';
import type { Hand } from './fight-hand';

// The question asked from the focus, on every frame (OR-1451, engine-focus.md §4): the focus, and while it is a talk,
// the talk's menu, worked out once here for every client (the page draws it, the terminal prints it, the runner offers
// it). Examination, the map, the place's parts and sheets join it in their own steps.
// At the place, its rows: the four, then the rest a page at a time (PlaceQuestion, OR-1490), asked of the resting
// scene's menu.
// In a fight, its hand (SheetTree, OR-2062): its kinds of move and whom each is aimed at, every row and what it is
// inside, a client choosing only which are open.
// armed: the grave act chosen once (OR-2802), by its command and what it says, which asks again before it is done: the
// session's (Focus.armed), every client reading it here (Grave.press, Armed).
// marks: the leaves each of the scene's marks is the fold of (the place's own, the map's, each row's, each lens's: the
// resting scene's, whatever the focus), where the resting scene's menu is asked (MenuTree.marks): every client draws
// its marks from these (OR-2803).
// ways: every way from here, with what goes by it and its marks (PlaceWays), whatever the focus, where the resting
// scene's menu is asked: the page's Go…, its ways lens and its rail read them as they are (OR-2803).
// resting: the resting scene's menu (its rows, sections, scene, the journeys and the places about, what the glance
// leads with and where each row is drawn: MenuTree), and books, the pack and each of the company's own page
// (SheetTree.books): a client draws them as they are, with the folds it has open (QuestionMenu.drawn, OR-2803).
export interface Question {
  focus: Focus; talk?: TalkAsked; place?: PlaceAsked; fight?: SheetNode; armed?: Armed; marks?: MenuMarks;
  ways?: WayNode[]; resting?: Resting; books?: Books;
  // A new game's opening told apart, the page of it up and its rows (OpeningQuestion, OR-2412), while it is.
  opening?: OpeningAsked;
  // At the place, what the scene tells, part by part in the order it is told (SceneTold, OR-2413): every client draws
  // it as it is.
  told?: ToldPart[];
  // The views of the screen its step draws (ScreenViews.drawing: a talk, the counters where it is held), laid on the
  // frame's screen as it is asked (QuestionAsked), for every client alike: the step's render hint (TB-09, OR-8587).
  views?: ViewName[];
  // At the place at rest, each lens over it as the engine asks it (LensQuestion, OR-8098 rule 6): every page of it,
  // each at most four rows, every one of them the engine's.
  lenses?: Partial<Record<Lens, LensAsked>>;
  // The lens the player holds over the scene, whatever is done and wherever they go, till they put it away
  // (PlaySession.lens, OR-8539).
  lens?: Lens;
  // In a fight, its hand as the engine asks it (FightHand, OR-8098 rule 9): every level at most four rows.
  hand?: Hand;
}
export interface Armed { command: string; said: string }
// A conversation's question: whom, what has passed (its lines), and what can be said now, in the order it is drawn
// (an answer owed, a page of what can be said with Trade among it, taking leave; or, trading, what they buy of the
// company's, their wares and services, and Back); each row with its command, and the leaves each row's mark is the
// fold of (marks: the rows' by id; a reply asked already bears nothing, as the frame's marks hold it).
export interface TalkAsked {
  talk: Talk; lines: TalkLine[]; trading: boolean;
  // Asking them to go on, where they have more to say than their turn said (SpeechOwed): first of the rows.
  owed?: Choice;
  // The ids of what has been asked in it, and of what the last answer opened.
  asked: string[]; opened: string[];
  answers: Choice[]; shown: (Choice | 'trade')[]; page: { at: number; of: number }; trades: boolean;
  // Trading: what they would buy of the company's, the rest of their services, the wares on their counter, what they
  // would buy and cannot pay for, and what they buy.
  sales: Choice[]; services: Choice[]; wares: Ware[]; short: NonNullable<Counter['short']>; buys: Counter['buys'];
  // Why they will not deal with the company, where they will not (RefusalReading.why): said over the counter in place
  // of what they buy. Each of its rows is shut, and one with its price and how many are left had no room to say why.
  refused?: string;
  // The command that takes trade up (TradeQuestion.opens): on the side that bears a mark, else the question of which.
  opens: string;
  // Every row of the question as drawn, each with its command: Trade (opens), the next page
  // (focus:page:<n>), Back from trading (focus:trade:off) and the leave (take_leave, or focus:place) among them;
  // trading, a page of the trade (TradeQuestion, OR-2551), each row's price its own, More… and Back. page: the
  // talk's page, or trading, the trade's.
  rows: Choice[]; marks: Record<string, Leaf[]>;
  // Trading, the list the rows hold (TradeQuestion: the side of the trade shown, its entries one item among the page's
  // four, doc/design/menu-items.md rule 10), which every client draws together.
  list?: Listed;
  // Each row's intent, title and why, by its id (RowDepths, OR-2223), set as the question is asked (MenuTree.question).
  depths?: Record<string, Depth>;
}
export class TalkQuestion {
  static readonly trade = 'talk:trade';
  static readonly more = 'talk:more';
  static readonly back = TradeQuestion.back;
  // The menu a client draws while the focus is a talk: the question's rows, the scene kept whole so that what is said
  // is said to them by name (MenuModel.said).
  static menu(frame: Pick<Frame, 'screen' | 'question'>): Menu | undefined {
    const t = frame.question?.talk;
    if (!t) { return undefined; }
    return { scene: SceneModel.build(frame.screen), talk: t.talk, choices: t.rows, sections: [{ id: t.talk.subject.id,
      title: t.talk.subject.name, tone: 'person', glyph: '☺', choices: t.rows }] };
  }
  static of(frame: Pick<Frame, 'screen' | 'leaf'>, focus: Focus, conversation?: Conversation,
    campaign?: CampaignView): Question {
    if (focus.kind !== 'talk') { return { focus }; }
    const talk = this.talk(frame, focus);
    return talk ? { focus, talk: this.asked(frame, focus, { talk, conversation, campaign }) }
      : { focus: { kind: 'place' } };
  }
  // The one talked with as the scene holds them, their leave the session's own where the world has none to take (a
  // companion's talk, turned to by its holder).
  private static talk(frame: Pick<Frame, 'screen'>, focus: Extract<Focus, { kind: 'talk' }>): Talk | undefined {
    const talk = Attending.talk(SceneModel.build(frame.screen), focus.with);
    if (!talk) { return undefined; }
    return talk.leave.command ? talk : { ...talk, leave: { ...talk.leave, command: 'focus:place' } };
  }
  private static fronted(salient: Choice[], care: Choice[], bearing: (c: Choice) => boolean): (Choice | 'trade')[] {
    const [coloured, plain] = [true, false].map(b => salient.filter(c => !care.includes(c) && bearing(c) === b));
    return [...care, ...coloured!, 'trade', ...plain!];
  }
  private static asked(frame: Pick<Frame, 'screen' | 'leaf'>,
    focus: Extract<Focus, { kind: 'talk' }>,
    context: { talk: Talk; conversation?: Conversation; campaign?: CampaignView }): TalkAsked {
    const { talk, conversation, campaign } = context;
    const screen = frame.screen, g = frame.leaf.glance, who = talk.subject.id;
    const counter = screen.trade?.find(c => c.id === who), { wares, rest } = Wares.of(counter, talk.replies);
    const all = Attending.all(TalkFocus.simple(rest)), asked = this.ids(all, conversation?.asked ?? []);
    // In the order they stood on the page before (TalkFocus.stood).
    const heard = conversation?.heard?.flatMap(put => this.ids(all, [put]));
    const led = g?.acts.find(a => a.subject === who)?.for;
    // What the place led with about them as they were turned to, or as it leads now.
    const marked = conversation?.turned.length ? conversation.turned
      : (g?.acts ?? []).filter(a => a.subject === who).flatMap(a => (a.inside ?? []).map(x => x.command));
    // What bears a colour of the Atlas, by its one fold (Threads, the owner, 30 November: "the heuristic should promote
    // those actions"): among the few before what bears none.
    const replies = this.replies(g, talk, screen.paying ?? [], asked);
    const coloured = Object.keys(replies).filter(id => Emphasis.ranked(replies[id]!.flatMap(l => l.witnesses
      .flatMap(w => w.aspects)), true).length);
    const focused = TalkFocus.of(rest, { ...led ? { led } : {}, marked, ...heard ? { heard } : {}, asked,
      weighty: screen.weighty ?? [], paying: screen.paying ?? [], coloured });
    const trades = wares.length > 0 || focused.services.length > 0 || (counter?.buys.length ?? 0) > 0;
    // Asking them to go on stands over the first page, and takes a row of its four; the pages after have that row back,
    // and hold two things apiece (OR-12758: one more at a turn, four turns to Trade).
    const { on, past } = SpeechOwed.rows(focus.owed, who), lead = on ? 1 : 0;
    // Three rows beside the leave, everything counted (doc/design/menu-items.md rule 2: owed speech takes a slot).
    const { owed, first, room } = this.answered(focused.answers, on ? 2 : 3);
    const { sales, rest: services } = TalkFocus.parted(focused.services);
    // Trade leads only where there is something worth trading, or where what is had of them bears a colour (a
    // valuable they would buy: thread-1130); else what the company lacks and needs stands in its place, and the counter
    // waits a page down (TradeUse). Where Trade bears a colour, it stands among the few that bear one.
    const use = TradeUse.of(campaign, wares, sales), bearing = TalkFocus.marked.bind(TalkFocus, new Set(coloured));
    // What is had of them for coin, the trade's own rows: their services, and each ware's buying (the owner's play, 4
    // December: the gold had led to Falkor for his herbs, and Trade over them bore nothing, the buying gold inside).
    const counted = [...focused.services, ...wares.flatMap(w => w.buy ? [w.buy] : [])];
    const bears = Attending.all(counted).some(bearing), leads = trades && (use.useful || bears);
    // Their care, for a company with one of it hurt or down, a bed at night, and whatever of theirs the talk is led
    // for, each a row of its own before what is said, never only inside Trade (impatient-presser-v3-1, P73, and v3-4,
    // P143).
    const care = TradeUse.care(screen, Attending.all(focused.services), { led, wanted: use.wanted });
    // News of whatever they have heard comes after all of it, what the company lacks among it (TalkFocus).
    const [news, own] = [true, false].map(n => focused.salient.filter(c => !!c.news === n)) as [Choice[], Choice[]];
    const wanted = trades && !leads ? use.wanted.filter(c => !care.includes(c)) : [];
    const salient = TalkFocus.told([...first, ...care, ...own, ...wanted, ...news]);
    // Their care first of all: the bed kept for a company at night had stood on the second page, behind a blue question
    // and a green Trade (OR-12602).
    const order = this.after(past, asked, leads && bears
      ? [...this.fronted(salient, care, bearing), ...focused.more]
      : [...salient, ...leads ? ['trade' as const] : [], ...focused.more]);
    // Everything asked and nothing new to say (OR-5445): the page leads with the leave, and what can be asked again is
    // a page on (Ask again…). A gold-follower on Iscoed had asked Carlin each thing again twice over, the leave beside
    // it unchosen for ten turns.
    const spent = !salient.length && !leads && !focused.answers.length && !on && !past.length && order.length > 0
      && order.every(c => c !== 'trade' && this.spent(asked, c));
    // What Trade bears is what is had within it, as its row's mark is (marks): a talk green for what they would buy had
    // put Trade past its More…, its colour counted as none.
    const hues = this.hued.bind(this, replies, counted), drawn = this.drawn.bind(this, replies);
    const tail = trades && !leads ? ['trade' as const] : [], later = [...order, ...tail];
    const said = this.stood(order, tail, { room, hues, shop: wares.length > 0, sold: use.wanted,
      kept: this.kept.bind(this, care, screen.paying), weighty: screen.weighty });
    const waits = owed.length > 0 && room === 1 && later.length > 1;
    // Beside an answer owed, what a colour promised, or else what the company needs of them (OR-11311: "Talk to
    // Zachariah about food" had opened on his question alone, the work for its keep behind Something else…).
    const promised = waits ? [...said.filter(c => hues(c).length), ...care].slice(0, 1) : [];
    const paged = spent ? this.rested(later, room, focus.page, wares.length ? ['trade'] : [])
      : waits ? this.waiting(later, promised, focus.page) : Paging.of(said, room + lead, focus.page, { lead });
    const trade = { sales, services, wares, short: counter?.short ?? [] };
    const out = { talk, lines: conversation?.lines ?? [], trading: focus.trading,
      ...on && !paged.at ? { owed: on } : {}, asked, opened: [...focused.opened],
      answers: waits && paged.at ? [] : owed, shown: paged.shown, trades, ...trade,
      page: { at: paged.at, of: paged.pages }, ...this.dealt(who, trade, { counter, campaign, drawn }) };
    const traded = focus.trading ? TradeQuestion.rows(out, { page: focus.page, who: counter?.name ?? talk.subject.name,
      purse: screen.purse.coin, drawn, asks: !!focus.asks }) : undefined;
    const rows = this.named(traded?.rows ?? this.talking(out, salient, focused.more), campaign);
    const hidden = traded?.hidden ?? later
      .filter(x => !paged.shown.includes(x)).flatMap(x => x === 'trade' ? counted : [x]);
    return { ...out, ...traded ? { page: traded.page } : {}, ...traded?.list ? { list: traded.list } : {}, rows,
      marks: this.marks(rows, replies, { services: counted, hidden, sides: traded?.sides ?? {},
        leave: this.left(g, who, talk, replies),
        talk: traded ? [...focused.answers, ...salient, ...focused.more] : [] }) };
  }
  // The rest of an earlier answer (SpeechOwed.past): after what has not been asked, before what only says itself again.
  private static after(past: Choice[], asked: string[], asks: (Choice | 'trade')[]): (Choice | 'trade')[] {
    const at = asks.findLastIndex(c => c === 'trade' || !this.spent(asked, c)) + 1;
    return [...asks.slice(0, at), ...past, ...asks.slice(at)];
  }
  // How the trade opens, and what they buy; or, where they will not deal with the company, why.
  private static dealt(who: string, trade: Trading, { counter, campaign, drawn }: { counter?: Counter;
    campaign?: CampaignView; drawn: Drawn }): Pick<TalkAsked, 'opens' | 'buys' | 'refused'> {
    const no = campaign && RefusalReading.read(campaign).find(r => r.host === who);
    return { opens: TradeQuestion.opens(trade, drawn), buys: no ? [] : counter?.buys ?? [],
      ...no ? { refused: RefusalReading.why(campaign, no) } : {} };
  }
  // The answers owed, and the rows left beside them. More of them than there are rows are turned through first of what
  // can be said: the shrine-keeper's three guesses and the carvings to think back to had made five of the page.
  private static answered(answers: Choice[], rows: number): { owed: Choice[]; first: Choice[]; room: number } {
    return answers.length > rows ? { owed: [], first: answers, room: rows }
      : { owed: answers, first: [], room: rows - answers.length };
  }
  private static hued(replies: Record<string, Leaf[]>, counted: Choice[], c: Choice | 'trade'): string[] {
    return this.hues(c === 'trade' ? this.fold(replies, counted) : replies[c.id]);
  }
  private static drawn(replies: Record<string, Leaf[]>, c: Choice): number {
    return TradeQuestion.drawn(this.hues(replies[c.id]));
  }
  // Each row in the name its act was given in play, where it has one.
  private static named(rows: Choice[], campaign?: CampaignView): Choice[] {
    if (!campaign) { return rows; }
    const kept = PlayerFrame.keptRows(campaign);
    return rows.map(row => {
      const name = kept.find(r => r.choice.id === row.id)?.choice.name;
      return name ? { ...row, label: name } : row;
    });
  }
  // Every colour the talk bears on its first page where it can be: one past the page's More… takes the place of the
  // last plain row before it, never what pays (s0's gold-follower at Finnan's, rl1fix-1205: the bounty and his plain
  // question about the matter on the page, the blue question of who drew the map past it, his talk's row blue at the
  // place). A colour already on the page leaves the order as it was (the rats the notice sent the company to Holgar
  // about, plain, before the first of his blue questions).
  private static hues(leaves: readonly Leaf[] | undefined): string[] {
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
  private static stood(asks: (Choice | 'trade')[], tail: 'trade'[], { room, hues, kept, weighty, shop, sold }: {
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
  // What gives its place to nothing: their care, and what pays.
  private static kept(care: Choice[], paying: string[] | undefined, c: Choice | 'trade'): boolean {
    return c !== 'trade' && (care.includes(c) || TalkFocus.kept(c, paying ?? []));
  }
  private static waiting<T>(order: T[], promised: T[], page: number): { shown: T[]; at: number; pages: number } {
    return promised.length ? { shown: promised, at: 0, pages: 1 } : this.rested(order, 3, page);
  }
  // A talk with nothing new in it: its first page the leave alone, what can be asked again on the pages after.
  // lead: what stands on that first page all the same, and on none after (a shopkeeper's Trade).
  private static rested<T>(order: T[], room: number, page: number, lead: T[] = []):
    { shown: T[]; at: number; pages: number } {
    // A page of what can be asked again keeps a row for the turn on (Ask again…), the leave the fourth.
    const rest = order.filter(c => !lead.includes(c)), per = Math.max(1, room - 1);
    const pages = 1 + Math.ceil(rest.length / per), at = ((page % pages) + pages) % pages;
    return { shown: at ? rest.slice((at - 1) * per, at * per) : lead, at, pages };
  }
  // Talking: an answer owed, the page shown (Trade in its place among it), taking leave, and the next page, which says
  // which of how many this one is.
  private static talking(q: Omit<TalkAsked, 'rows' | 'marks'>, salient: Choice[], more: Choice[]): Choice[] {
    const again = !q.trades && [...salient, ...more].every(c => this.spent(q.asked, c));
    const next = q.page.of > 1 ? [{ id: this.more, tone: 'person' as const, command: `focus:page:${q.page.at + 1}`,
      label: `${again ? 'Ask again…' : 'Something else…'} (${q.page.at + 1} of ${q.page.of})` }] : [];
    return [...q.owed ? [q.owed] : [], ...q.answers, ...q.shown.map(c => c === 'trade' ? { id: this.trade, label: 'Trade', tone: 'person' as const,
      command: q.opens } : c), q.talk.leave, ...next];
  }
  // What each thing to say bears, as the talk drawer marks it: itself, or what it opens; asked again, or put already
  // in this talk, nothing (see MenuTree.replies).
  private static replies(g: Frame['leaf']['glance'], talk: Talk, paying: readonly string[], asked: string[]):
    Record<string, Leaf[]> {
    const out: Record<string, Leaf[]> = {};
    for (const c of Attending.all(talk.replies)) {
      out[c.id] ??= Fold.paid(g, c, c.id, paying).filter(l => !asked.includes(l.id));
    }
    return out;
  }
  // Each row's leaves: a reply's own; Trade, the fold of the services and wares; the next page, of what is not in view;
  // Back from trading, of what is to be said beside the trade (the owner's play, 3 December: the debt's coin in hand at
  // the creditor's counter, "Pay your debt" gold in the talk behind it, and nothing gold in the trade; OR-7352).
  private static marks(rows: Choice[], replies: Record<string, Leaf[]>,
    of: { services: Choice[]; hidden: Choice[]; talk: Choice[]; leave: Record<string, Leaf[]>;
      sides: Record<string, Choice[]> }):
    Record<string, Leaf[]> {
    // Buying or selling asked first, each by what is on that side.
    const sides = Object.fromEntries(Object.entries(of.sides).map(([id, cs]) => [id, this.fold(replies, cs)]));
    return Object.fromEntries(rows.map(r => [r.id, of.leave[r.id] ?? sides[r.id]
      ?? (r.id === this.trade ? this.fold(replies, of.services)
      : r.id === this.more || r.id === TradeQuestion.more ? this.fold(replies, of.hidden)
        : r.id === TradeQuestion.back ? this.fold(replies, of.talk) : replies[r.id] ?? [])]));
  }
  // The leave, where nothing to be said here carries the aim on and its next step lies at the place: the aim's gold
  // alone, of that step (OR-9501). The leave had borne nothing, so that a talk the aim had led into, its topic put,
  // left the page with no gold on it, and the oubliette's builder had made Wenna's plan an act of the pit.
  private static left(g: Frame['leaf']['glance'], who: string, talk: Talk, replies: Record<string, Leaf[]>):
    Record<string, Leaf[]> {
    if (Object.values(replies).some(ls => ls.some(l => this.aimed(l)))) { return {}; }
    const steps = (g?.acts ?? []).filter(a => a.continues && a.subject !== who)
      .map(a => Fold.step(a.choice, [Attest.only(Attest.witness(g, a.choice), 'undertaking')])).filter(l => this.aimed(l));
    return steps.length ? { [talk.leave.id]: steps } : {};
  }
  private static aimed(l: Leaf): boolean {
    return l.witnesses.some(w => w.aspects.includes('undertaking'));
  }
  // A ware bought for each of the company in turn is folded by each of its buyings.
  private static fold(replies: Record<string, Leaf[]>, cs: Choice[]): Leaf[] {
    return Attending.all(cs).filter(c => !c.children?.length || c.command).flatMap(c => replies[c.id] ?? []);
  }
  // A reply put already, or asked again.
  private static spent(asked: string[], c: Choice): boolean {
    return asked.includes(c.id) || !!c.again;
  }
  // The ids of what can be said that are one of these (by its id as it was drawn, or the command it did).
  private static ids(all: Choice[], put: string[]): string[] {
    const of = new Set(put);
    return all.filter(c => of.has(c.id) || (c.command && of.has(c.command))).map(c => c.id);
  }
}
