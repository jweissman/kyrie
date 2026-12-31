import type { Choice } from '../presentation/choice-list';
import { Attending, type Talk } from '../presentation/attending';
import { SceneModel } from '../presentation/scene';
import { TalkFocus } from '../presentation/talk-focus';
import type { Counter } from '../presentation/trade-model';
import type { Frame } from '../creation/protocol';
import { Fold, type Leaf } from '../presentation/fold';
import { Attest } from '../presentation/attest';
import type { Focus, Conversation } from '../session/focus';
import { Wares, type Ware } from './wares';
import { TradeQuestion, type Drawn, type Listed, type Trading } from './trade-question';
import { TalkPages } from './talk-pages';
import { TradeUse } from './trade-use';
import type { TalkLine } from './talk-lines';
import type { Menu } from './menu-model';
import type { CampaignView } from '../campaign-view';
import { PlayerFrame } from '../presentation/player-frame';
import { RefusalReading } from '../presentation/refusal-reading';
import { Knowing } from '../presentation/knowing';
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
import { type Onward, TalkOnward } from './talk-onward';
import { TalkHire } from './talk-hire';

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
  // The company's own words, under one row of its rows (TalkPages.folded), where they are.
  own?: Choice[];
  // On the page of what somebody who would come along can do (TalkHire), what it tells: its lines, by themselves.
  brings?: string[];
  // The command that takes trade up (TradeQuestion.opens): on the side that bears a mark, else the question of which.
  opens: string;
  // The way on from the talk, among the rows where the page has one to spare, or the aim's next step lies there: the
  // row the place's page would light with the talk closed (TalkOnward).
  onward?: Choice;
  // What the talk is left by, offered on every page of it for each client to draw its own way (DR-332, OR-9744: the
  // page an × in the corner, and Escape; the terminal its back): a row of the four only where there is nothing else to
  // say or do. Of somebody who waits on an answer it is their leave, their question left as it is. Trading, it goes
  // back to what can be said (TradeQuestion.back), as is the page of the company's own words; whom a thing is
  // for, to the counter.
  dismiss: Choice;
  // Every row of the question as drawn, each with its command: Trade (opens), the next page
  // (focus:page:<n>) and the leave where it is one (focus:place, or take_leave); trading, a page of the trade
  // (TradeQuestion, OR-2551), each row's price its own, with the turn to its other side. page: the talk's page, or
  // trading, the trade's.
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
  // The place's own rows again, nothing done: what a talk is left by (TalkAsked.dismiss).
  static readonly away: Choice = { id: 'talk:leave', label: 'Leave it there…', tone: 'person', command: 'focus:place' };
  // The menu a client draws while the focus is a talk: the question's rows, the scene kept whole so that what is said
  // is said to them by name (MenuModel.said).
  static menu(frame: Pick<Frame, 'screen' | 'question'>): Menu | undefined {
    const t = frame.question?.talk;
    if (!t) { return undefined; }
    return { scene: SceneModel.build(frame.screen), talk: t.talk, choices: t.rows, sections: [{ id: t.talk.subject.id,
      title: t.talk.subject.name, tone: 'person', glyph: '☺', choices: t.rows }] };
  }
  // onward: the way on from it, at the place it is held in (TalkOnward), asked only of a page with a row to spare.
  static of(frame: Pick<Frame, 'screen' | 'leaf'>, focus: Focus, { conversation, campaign, onward }: {
    conversation?: Conversation; campaign?: CampaignView; onward?: (who: string) => Onward | undefined } = {}):
    Question {
    if (focus.kind !== 'talk') { return { focus }; }
    const found = Attending.talk(SceneModel.build(frame.screen), focus.with);
    if (!found) { return { focus: { kind: 'place' } }; }
    const answers = TalkOnward.answers(campaign, focus.with, found.replies), talk = this.leaving(found, answers);
    const context = { talk, conversation, campaign, answers, ...answers ? {} : { onward } };
    return { focus, talk: this.asked(frame, focus, context) };
  }
  // The one talked with as the scene holds them, with the row their page is left by: the turn to the place; or, where
  // they wait on an answer, their leave (the session's own where the world has none to take, of a companion).
  private static leaving(talk: Talk, answers: boolean): Talk {
    if (!answers) { return { ...talk, leave: this.away }; }
    return talk.leave.command ? talk : { ...talk, leave: { ...talk.leave, command: this.away.command! } };
  }
  // What the place led with about them as they were turned to, or as it leads now.
  private static turnedBy(g: Frame['leaf']['glance'], who: string, conversation?: Conversation): string[] {
    return conversation?.turned.length ? conversation.turned
      : (g?.acts ?? []).filter(a => a.subject === who).flatMap(a => (a.inside ?? []).map(x => x.command));
  }
  private static asked(frame: Pick<Frame, 'screen' | 'leaf'>,
    focus: Extract<Focus, { kind: 'talk' }>,
    context: { talk: Talk; answers: boolean; conversation?: Conversation; campaign?: CampaignView;
      onward?: ((who: string) => Onward | undefined) | undefined }): TalkAsked {
    const { talk, conversation, campaign } = context, { screen, leaf: { glance: g } } = frame, who = talk.subject.id;
    const counter = screen.trade?.find(c => c.id === who), { wares, rest } = Wares.of(counter, talk.replies);
    const all = Attending.all(TalkFocus.simple(rest)), asked = this.ids(all, conversation?.asked ?? []);
    // In the order they stood on the page before (TalkFocus.stood).
    const heard = conversation?.heard?.flatMap(put => this.ids(all, [put]));
    // What the page leads to them for: within their talk, or the act itself, a row of the page (Served).
    const act = g?.acts.find(a => a.subject === who), led = act?.for ?? act?.command;
    const marked = this.turnedBy(g, who, conversation), cheaper = Knowing.cheaper(campaign, who, all);
    // What bears a colour of the Atlas, by its one fold (Threads, the owner, 30 November: "the heuristic should promote
    // those actions"): among the few before what bears none.
    const replies = this.replies(g, talk, screen.paying ?? [], asked);
    const coloured = Object.keys(replies).filter(id => TalkPages.hues(replies[id]).length);
    const focused = TalkFocus.of(rest, { ...led ? { led } : {}, cheaper, marked, ...heard ? { heard } : {}, asked,
      weighty: screen.weighty ?? [], paying: screen.paying ?? [], coloured, leading: screen.leading ?? [] });
    const trades = wares.length > 0 || focused.services.length > 0 || (counter?.buys.length ?? 0) > 0;
    // Asking them to go on stands over the first page, and takes a row of its four; the pages after have that row back.
    const hire = TalkHire.rows(all, talk), { on, past } = TalkHire.owed(focus.owed, who, hire);
    const steps = this.steps(g, talk, replies, focused.answers), lead = Number(!!on) + Number(steps);
    // Four rows, everything counted (doc/design/menu-items.md rule 2).
    const { owed, first, room } = this.answered(focused.answers, TalkFocus.rows - lead);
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
    // P143). And where the row they were turned to by named what they are needed for, that before anything (OR-13384).
    const { care, sought } = TradeUse.called(screen, Attending.all(focused.services),
      { led, named: conversation?.led, asked, wanted: use.wanted });
    // News of whatever they have heard comes after all of it, what the company lacks among it (TalkFocus).
    const [news, own] = [true, false].map(n => focused.salient.filter(c => !!c.news === n)) as [Choice[], Choice[]];
    const wanted = trades && !leads ? use.wanted.filter(c => !care.includes(c)) : [];
    const salient = TalkPages.salient([...first, ...care, ...own, ...wanted, ...news], { sought, care, cheaper });
    // Their care first of all: the bed kept for a company at night had stood on the second page, behind a blue question
    // and a green Trade (OR-12602).
    const { order, own: mine } = TalkHire.ordered(TalkPages.ordered({ salient, more: focused.more, past, care,
      cheaper }, { asked, room: room - Number(trades && !leads), leads, bears, bearing }), hire, talk, replies);
    if (mine.length) { replies[TalkPages.own.id] = mine.flatMap(c => replies[c.id] ?? []); }
    // Everything asked and nothing new to say (OR-5445): the page leads with the leave, and what can be asked again is
    // a page on (Ask again…). A gold-follower on Iscoed had asked Carlin each thing again twice over, the leave beside
    // it unchosen for ten turns.
    const spent = !(salient.length || leads || focused.answers.length || on || past.length) && this.over(asked, order);
    // What Trade bears is what is had within it, as its row's mark is (marks): a talk green for what they would buy had
    // put Trade past its More…, its colour counted as none.
    const hues = this.hued.bind(this, replies, counted), drawn = this.drawn.bind(this, replies);
    const tail = trades && !leads ? ['trade' as const] : [], later = [...order, ...tail];
    const said = TalkPages.stood(order, tail, { room, hues, shop: !!wares.length, weighty: screen.weighty,
      sold: use.wanted, kept: TalkPages.kept.bind(TalkPages, TalkHire.kept(hire, care, cheaper), screen.paying) });
    // Beside an answer owed, what a colour promised, or else what the company needs of them (OR-11311: "Talk to
    // Zachariah about food" had opened on his question alone, the work for its keep behind Something else…). With two
    // answers to choose of, what was left had been turned through a row at a time, six pages of it (OR-13406).
    const waits = later.length > room && room > 0 && owed.length > Number(room > 1), { leading } = screen;
    const promised = waits ? TalkPages.promised(said, [sought, care], { hues, leading, room }) : undefined;
    // Where the answers they wait on leave no row, there is nothing else to say until one is given (OR-13337: a healer
    // asking for a plant's name, with more to say besides, had made five of the page).
    const paged = room ? TalkPages.of({ page: focus.page, room, lead }, { said, later, spent,
      trade: wares.length ? ['trade'] : [], promised }, focus.brings ? hire : focus.own ? mine : []) : { shown: [], at: 0, pages: 1 };
    const trade = { sales, services, wares, short: counter?.short ?? [] };
    const out = { talk, dismiss: focus.trading ? TradeQuestion.back : paged.own ? this.said(paged.at) : talk.leave,
      ...this.heard(focus, { talk, hire, all, campaign }, conversation), trading: focus.trading, asked, ...trade,
      ...on && !paged.at && !paged.own ? { owed: on } : {}, ...mine.length ? { own: mine } : {},
      answers: waits && paged.at ? [] : owed, shown: paged.shown, page: { at: paged.at, of: paged.pages },
      ...this.dealt(who, trade, { counter, campaign, drawn }), trades, opened: [...focused.opened] };
    const beyond = focus.trading ? [...focused.answers, ...salient, ...focused.more] : [];
    const traded = !focus.trading ? undefined : TradeQuestion.rows(out, { ...this.turned(focus), drawn,
      who: counter?.name ?? talk.subject.name, purse: screen.purse.coin, aimed: this.golden(replies, beyond) });
    const { beside, ...named } = traded || paged.own ? this.alone((traded?.rows ?? paged.shown) as Choice[], campaign)
      : this.leading(this.talking(out), { ...context, out, steps, all: [...salient, ...focused.more] });
    const hidden = traded?.hidden ?? this.unshown(later, paged.shown, counted);
    return { ...out, ...named, ...this.countered(traded, focus.page),
      marks: this.marks(named.rows, replies, { services: counted, hidden, sides: traded?.sides ?? {},
        leave: this.left(g, talk, replies, beside), talk: beyond }) };
  }
  // Which page of the counter is asked for, or which of its questions: what of theirs, or whom a thing is for.
  private static turned({ page, asks, whom }: Extract<Focus, { kind: 'talk' }>): { page: number; asks: boolean;
    whom: string | undefined } { return { page, asks: !!asks, whom }; }
  // What is behind the page's turn, Trade by all that is had in it.
  private static unshown(later: (Choice | 'trade')[], shown: (Choice | 'trade')[], counted: Choice[]): Choice[] {
    return later.filter(x => !shown.includes(x)).flatMap(x => x === 'trade' ? counted : [x]);
  }
  // The counter's own page and list over the talk's; asking whom a thing is for, it is left for the page it was on.
  private static countered(traded: ReturnType<typeof TradeQuestion.rows> | undefined, page: number):
    Partial<Pick<TalkAsked, 'page' | 'dismiss' | 'list'>> {
    return !traded ? {} : { page: traded.page, ...traded.asks ? { dismiss: this.said(page) } : {},
      ...traded.list ? { list: traded.list } : {} };
  }
  // Its rows as they are named: what can be said (asks), the way on from it (beside) where the page has a row to spare
  // (the first keeps one for the aim's step, where it lies there), and the turn to its next page. The leave is a row
  // where there is nothing else to say or do (DR-332, OR-9744), or that step is no one row's of the place: in its gold
  // then (left).
  private static leading(asks: Choice[], { talk, campaign, onward, out, all, steps }: { talk: Talk;
    campaign?: CampaignView; onward?: ((who: string) => Onward | undefined) | undefined;
    out: Pick<TalkAsked, 'page' | 'trades' | 'asked'>; all: Choice[]; steps: boolean }):
    Pick<TalkAsked, 'rows' | 'onward'> & { beside?: Onward } {
    const { at, of } = out.page, next = of > 1 ? [{ id: this.more, tone: 'person' as const, command: `focus:page:${at + 1}`,
      label: this.again(out, all) ? 'Ask again…' : 'Something else…' }] : [];
    const beside = asks.length + next.length > 3 ? undefined : onward?.(talk.subject.id);
    const led = !!beside?.leaves.some(l => this.aimed(l)), full = asks.length + next.length + Number(!!beside) > 3;
    const leaves = (!asks.length && !beside) || (steps && !at && !led && !full);
    const rows = this.named([...asks, ...beside ? [beside.row] : [], ...leaves ? [talk.leave] : [], ...next], campaign);
    return { rows, ...beside ? { onward: rows.find(r => r.id === beside.row.id)!, beside } : {} };
  }
  // The rows of a page of the trade, or of the company's own words, with no way on from the talk beside them.
  private static alone(rows: Choice[], campaign?: CampaignView): { rows: Choice[]; beside?: undefined } {
    return { rows: this.named(rows, campaign) };
  }
  // Back from the company's own words, to the page they were turned to from: what that page is left by (DR-540).
  private static said(page: number): Choice {
    return { id: 'talk:own:back', label: 'Back', tone: 'person', command: `focus:page:${page}` };
  }
  // Whether all that is left of a talk is asked already, an unlikely word by the way aside. A word by the way alone
  // (nothing to ask again) is no such page: it stands beside the leave, and makes no fold.
  private static over(asked: string[], order: (Choice | 'trade')[]): boolean {
    const spent = TalkPages.spent.bind(TalkPages, asked);
    return order.some(c => c !== 'trade' && spent(c))
      && order.every(c => c !== 'trade' && (spent(c) || (TalkFocus.aside(c) && !TalkFocus.favoured(c))));
  }
  // What has passed between them; or, where it is asked what somebody who would come along can do, that alone.
  private static heard(focus: Extract<Focus, { kind: 'talk' }>,
    { talk, hire, all, campaign }: { talk: Talk; hire: Choice[]; all: Choice[]; campaign: CampaignView | undefined },
    conversation?: Conversation):
    Pick<TalkAsked, 'lines' | 'brings'> {
    const told = focus.brings && hire.length ? TalkHire.told(talk) : [];
    if (told.length) { return { lines: told, brings: told.map(l => l.text) }; }
    return { lines: conversation?.lines.length ? conversation.lines : TalkHire.put(campaign, focus.with, all) };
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
    return TalkPages.hues(c === 'trade' ? this.fold(replies, counted) : replies[c.id]);
  }
  private static drawn(replies: Record<string, Leaf[]>, c: Choice): number {
    return TradeQuestion.drawn(TalkPages.hues(replies[c.id]));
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
  // Talking: an answer owed, and the page shown (Trade in its place among it).
  private static talking(q: Pick<TalkAsked, 'owed' | 'answers' | 'shown' | 'opens'>): Choice[] {
    return [...q.owed ? [q.owed] : [], ...q.answers, ...q.shown.map(c => c === 'trade' ? { id: this.trade,
      label: 'Trade', tone: 'person' as const, command: q.opens } : c)];
  }
  // Whether the pages after hold only what has been asked.
  private static again(q: Pick<TalkAsked, 'trades' | 'asked'>, all: Choice[]): boolean {
    return !q.trades && all.every(c => TalkPages.spent(q.asked, c));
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
        : r.id === TradeQuestion.back.id ? this.fold(replies, of.talk) : replies[r.id] ?? [])]));
  }
  // The leave, where nothing to be said here carries the aim on and its next step lies at the place: the aim's gold
  // alone, of that step (OR-9501). The leave had borne nothing, so that a talk the aim had led into, its topic put,
  // left the page with no gold on it, and the oubliette's builder had made Wenna's plan an act of the pit.
  // The way on beside it bears what it bears at the place, but for the aim's gold while something to be said here has
  // it; and where it has that gold, the leave has none.
  private static left(g: Frame['leaf']['glance'], talk: Talk, replies: Record<string, Leaf[]>, on?: Onward):
    Record<string, Leaf[]> {
    const here = this.held(replies);
    const beside = on ? { [on.row.id]: here ? on.leaves.filter(l => !this.aimed(l)) : on.leaves } : {};
    if (on?.leaves.some(l => this.aimed(l))) { return beside; }
    const steps = this.elsewhere(g, talk, replies);
    return { ...beside, ...steps.length ? { [talk.leave.id]: steps } : {} };
  }
  private static held(replies: Record<string, Leaf[]>): boolean {
    return Object.values(replies).some(ls => ls.some(l => this.aimed(l)));
  }
  // The aim's next step where it lies at the place, and nothing to be said here carries the aim on.
  private static elsewhere(g: Frame['leaf']['glance'], talk: Talk, replies: Record<string, Leaf[]>): Leaf[] {
    return this.held(replies) ? [] : (g?.acts ?? []).filter(a => a.continues && a.subject !== talk.subject.id)
      .map(a => Fold.step(a.choice, [Attest.only(Attest.witness(g, a.choice), 'undertaking')])).filter(l => this.aimed(l));
  }
  // Whether the first page keeps a row for the aim's next step: where it lies at the place, and nothing said here has
  // it. Beside an answer owed too, which stands before the way on and does not put its gold out (HeardFirst): Levan's
  // own question, once it waited for the company's, had left nothing gold on his page (OR-14163).
  private static steps(g: Frame['leaf']['glance'], talk: Talk, replies: Record<string, Leaf[]>, answers: Choice[]):
    boolean {
    return answers.length < TalkFocus.rows && !!this.elsewhere(g, talk, replies)[0];
  }
  // Whether the aim's gold is among these things to be said.
  private static golden(replies: Record<string, Leaf[]>, said: Choice[]): boolean {
    return this.fold(replies, said).some(l => this.aimed(l));
  }
  private static aimed(l: Leaf): boolean {
    return l.witnesses.some(w => w.aspects.includes('undertaking'));
  }
  // A ware bought for each of the company in turn is folded by each of its buyings.
  private static fold(replies: Record<string, Leaf[]>, cs: Choice[]): Leaf[] {
    return Attending.all(cs).filter(c => !c.children?.length || c.command).flatMap(c => replies[c.id] ?? []);
  }
  // The ids of what can be said that are one of these (by its id as it was drawn, or the command it did).
  private static ids(all: Choice[], put: string[]): string[] {
    const of = new Set(put);
    return all.filter(c => of.has(c.id) || (c.command && of.has(c.command))).map(c => c.id);
  }
}
