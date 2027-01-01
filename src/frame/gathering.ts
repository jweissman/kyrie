import type { Choice } from '../presentation/choice-list';
import { Attending } from '../presentation/attending';
import { Served } from '../presentation/served';
import { BoxRow } from './box-row';
import type { Seats } from './four-seats';
import { GatheredRow } from './gathered-row';
import { JustTold, type Told } from './just-told';
import { OnwardRows } from './onward-rows';
import { PlaceMarks } from './place-marks';
import { PlaceRest } from './place-rest';
import { QuestionPages } from './question-pages';
import type { RestingPage } from './resting-page';
import { StandingRow } from './standing-row';
import { ThingAsked } from './thing-asked';
import { TimeRow } from './time-row';
import { WaysElse } from './ways-else';
import { WaysRow } from './ways-row';

// Several rows of the rest, and the one that would ask for them: a thing's look, or a row of its own (GatheredRow).
interface Folded { row: Choice; of: Choice[] }
// What becomes of the rows the page leads with for a reason, where one that others are behind wants a place: what the
// company is about or needs is kept; or any is put off; or all are kept, and that row is on the page after.
type Led = 'kept' | 'off' | 'after';

// A place at rest is two pages at most (DR-510, OR-13284, OR-13261). Where its rows would be more, the places that the
// four leave empty are filled first, and then what they are gathered behind is tried in order, the least first:
// - what somebody here is led to for, put off the four, behind their talk, where that is a row as well;
// - whoever goes with the company, a row each wherever it came to, behind Talk among yourselves…;
// - the acts of a thing, which stand each on the page where there is room (OR-11130), behind its one look, and acts
//   alike behind one row of them;
// - the ways the first page does not lead with, behind More ways… (WaysRow);
// - what there is to do here, as little of it as does, behind More to do here…; and the last two together.
// A place that none of them makes two has the rest of its rows on flat pages (OR-7989).
export class Gathering {
  private constructor(private readonly page: RestingPage, private readonly at: Seats,
    private readonly led: Led = 'kept') {}
  // None while a speaker's rest is asked for among the four, nor over the moves of what the company is engaged in (the
  // third answer to a chalked riddle had been a page off, OR-6160). Where none makes it two, the one of fewest pages.
  // What the company is about or needs keeps its place first, and gives it only where that makes it two; where nothing
  // does, all that is led for a reason keeps its own, and More ways… heads the page after. At the landing of a port of
  // twelve ways the customs-house, where an aim held leads, was behind it, and the place was five pages still (iscoed;
  // OR-13445).
  static of(page: RestingPage, seats: Seats): Seats {
    const at = new Gathering(page, seats).own, { screen } = page.frame;
    if (page.reserved || (screen.engaged && !screen.warned) || this.pages(page, at) <= 2) { return at; }
    const us = new Gathering(page, at).talked(at);
    let to = at;
    for (const led of ['kept', 'off', 'after'] as const) {
      const by = new Gathering(page, us, led);
      if (led === 'off' && !by.gains) { continue; }
      to = by.least(at);
      if (this.pages(page, to) <= 2) { break; }
    }
    return to;
  }
  // A place for the turn to the rest among the four, given by a row that nothing keeps there, else by the one that
  // loses the least (OR-13766).
  static turned(page: RestingPage, seats: Seats): Seats {
    const at = this.turnedTo(page, seats), by = new Gathering(page, at, 'off');
    return by.fifth ? by.four ?? at : at;
  }
  // A place of two pages has four rows and the turn to the second, a fifth (DR-267, OR-13760). Where none of the four
  // asks for more, and two of them are ways, those behind More ways… make it a place there (WaysElse). The aim's way
  // keeps its row, and so does whatever stays. Where only one may be put off, or there is nothing but ways (a
  // crossroads, a passage), it goes to the rest: three rows, the turn being the fourth. Where no way may, or it is the
  // only one, the last act that nothing holds does (OR-13763): Tethys's first page had five.
  private static turnedTo(page: RestingPage, seats: Seats): Seats {
    const { frame: { screen }, came, room } = page, { pages, chain } = PlaceRest.pages(page, seats);
    if ((screen.engaged && !screen.warned) || chain < 2) { return seats; }
    // With whom the page has just told of in the places the four leave empty, as its first page has them.
    const by = new Gathering(page, seats), near = pages[0]!.rows.filter(c => !seats.four.includes(c));
    const at = by.off(seats, near, rows => ({ four: [...seats.four, ...rows] }));
    return at.four.length < room || [...at.four, ...came ? [came] : []].some(c => WaysElse.more(c)) ? seats
      : new Gathering(page, at).turning() ?? seats;
  }
  // As few of its own ways as leave the turn a place, and with them every way past the four: no more than have room
  // beside the turn on the page they are asked for by. None that is not yet taken is put off to the rest (OnwardRows).
  private turning(): Seats | undefined {
    const { page, at } = this, rows = [...at.four, ...page.came ? [page.came] : []], mine = this.goes(rows);
    const rest = PlaceRest.past(page, at), ways = this.goes(rest);
    const may = this.goes(at.four).filter(c => this.gives(c, at));
    if (!may.length || mine.length < WaysRow.fewest) { return this.yielded([]); }
    const off = may.slice(-Math.max(1, WaysRow.fewest - ways.length)), all = WaysRow.once([...off, ...ways]);
    const gathered = WaysRow.near(all, this.onward(all), false), many = gathered?.length ?? 0;
    const crossing = mine.length === rows.length && rest.every(c => ways.includes(c) || TimeRow.is(c));
    if (gathered && !crossing && many >= WaysRow.fewest && many < QuestionPages.acts) {
      return this.seated(at, off, gathered);
    }
    return this.yielded(may);
  }
  // The last of these ways that has been taken gives the turn its place, else the last act of the four that may, but
  // where the place would be a third page for it; a place's one way never does.
  private yielded(may: readonly Choice[]): Seats | undefined {
    const { at } = this, way = may.findLast(c => !this.onward([c]).length);
    const last = way ?? at.four.findLast(c => this.gives(c, at) && !this.goes([c]).length);
    const to = last && this.put(last);
    const longer = !!to && !way && Gathering.pages(this.page, to) > Math.max(2, Gathering.pages(this.page, at));
    return longer ? undefined : to;
  }
  // Whether the turn to the rest is a fifth row still: the page is full, it has more behind it, and no row of it has
  // the turn among its own (WaysElse).
  private get fifth(): boolean {
    const { page, at } = this, { engaged, warned } = page.frame.screen, behind = at.asks[WaysRow.id]?.length ?? 0;
    return !page.reserved && (!engaged || !!warned) && !at.turn && at.four.length >= page.room
      && !at.four.some(c => c.id === StandingRow.turn)
      && !(at.four.some(c => c.id === WaysRow.id) && behind > 0 && behind < QuestionPages.acts)
      && PlaceRest.pages(page, at).chain > 1;
  }
  // Where every row of the four is held or led for (OR-13766), the one that loses the least by it is a press further,
  // and the turn has its place: first of those that the company is not about and has no need of, then of the others.
  // Never the aim's way, a danger's blow, whoever has something new, nor the way back, which is the last of the four
  // (DR-231); and none where the place would be a third page for it.
  private get four(): Seats | undefined {
    const { page, at } = this, most = Math.max(2, Gathering.pages(page, at)), folds = this.folds(at);
    for (const c of this.givers) {
      for (const to of this.places(c)) {
        for (const by of [to, this.things(to, folds, at.four)]) {
          if (by && Gathering.pages(page, by) <= most) { return by; }
        }
      }
    }
    return undefined;
  }
  // A way already taken first, then what is done or said here, then what was held, and a way not yet taken last; never
  // the one prize a room's first page has (OR-13261).
  private get givers(): Choice[] {
    const { page, at: { four } } = this, prizes = four.filter(c => page.prize(c));
    const stays = [page.led[0]?.[0], ...prizes.length === 1 ? prizes : []];
    return four.filter(c => !page.stays(c) && !stays.includes(c) && c.does !== 'attack' && !c.command?.startsWith('focus:'))
      .toReversed().sort((a, b) => this.worth(a) - this.worth(b));
  }
  private worth(c: Choice): number {
    const about = this.page.ledFor(2).includes(c) ? 4 : 0;
    if (this.at.held.includes(c)) { return about + 2; }
    return about + (!this.goes([c]).length ? 1 : this.onward([c]).length ? 3 : 0);
  }
  // What this row's place could be: a way goes behind More ways… with the others, as many as leave the turn room there,
  // or beside them where it has pages of its own already; any row could go to the rest.
  private *places(c: Choice): Generator<Seats> {
    const { page, at } = this, had = at.asks[WaysRow.id];
    if (this.goes([c]).length && had) { yield this.more(c, had); }
    if (this.goes([c]).length && !at.four.some(x => x.id === WaysRow.id)) {
      const all = WaysRow.once([c, ...this.goes(PlaceRest.past(page, at))]), on = this.onward(all);
      const of = [...on, ...all.filter(x => !on.includes(x))].slice(0, QuestionPages.acts - 1);
      if (of.length >= WaysRow.fewest && of.includes(c)) { yield this.seated(at, [c], of); }
    }
    if (!this.onward([c]).length) { yield this.put(c); }
  }
  // One more of the four's behind More ways…, where it has pages of its own already: its place is the turn's.
  private more(c: Choice, had: readonly Choice[]): Seats {
    const { at } = this, of = [c, ...had], row = WaysRow.row(of), to = this.put(c);
    return { ...to, bumped: at.bumped, four: to.four.map(x => (x.id === WaysRow.id ? row : x)),
      asks: { ...at.asks, [WaysRow.id]: of } };
  }
  // One of the four put off to the rest, its place the turn's.
  private put(c: Choice): Seats {
    const { at } = this;
    return { ...at, four: at.four.filter(x => x !== c), bumped: [c, ...at.bumped], turn: true,
      promoted: Math.min(at.promoted, at.four.indexOf(c)) };
  }
  // Whether any row that the page leads with for a reason may give its place, where all of them are put off: where none
  // may, the place would be tried over again as it was with them kept (OR-13486: the green of a village, of thirty-five
  // rows, was laid fifty times over on the way to it, a fifth of what its page cost).
  private get gains(): boolean {
    return this.page.ledFor(2).some(c => !this.stays(c) && !this.at.held.includes(c));
  }
  // The first try that makes it two pages, else the one of fewest.
  private least(at: Seats): Seats {
    const { page, filled } = this, us = this.company(filled), all = this.company(filled, at.four);
    let least = at, fewest = Gathering.pages(page, at);
    // Where none of the company is among the four, it is one place to try and not two.
    for (const from of us === all ? [us] : [us, all]) {
      for (const by of this.tried(from)) {
        const to = by && this.talked(by), pages = to ? Gathering.pages(page, to) : fewest;
        if (to && pages < fewest) { [least, fewest] = [to, pages]; }
        if (fewest <= 2) { return least; }
      }
    }
    return least;
  }
  // What no other row is put in place of: what stays among the four, and what the page leads with first, which is on
  // its first page as itself. At a village's gate the set-out for an aim, the one way among the four, was behind More
  // ways… (OR-13431); so was the buyer of what the company had come home with (OR-13445).
  private stays(c: Choice): boolean { return this.page.stays(c) || c === this.page.led[0]?.[0]; }
  // Whether one of the four may give its place to a row that others are behind.
  private gives(c: Choice, { held }: Seats): boolean {
    return !this.stays(c) && !held.includes(c)
      && (this.led === 'off' || !this.page.ledFor(this.led === 'kept' ? 2 : 3).includes(c));
  }
  // Each try, worked out only as it is come to, and none that is one of the others again: what nothing folds in is the
  // same with all of it folded, and what none of the four's ways may be put off is no try of its own.
  private *tried(us: Seats): Generator<Seats | undefined> {
    yield this.filled;
    yield us;
    const folds = this.folds(us), all = this.folded(us, folds, true);
    if (folds.length) { yield this.folded(us, folds); }
    yield this.ways(us);
    if (folds.length) { yield this.ways(all); }
    const given = this.given(all);
    if (folds.length) { yield this.ways(this.given(us)); }
    yield this.ways(given);
    yield this.things(all, folds);
    const ways = this.ways(all, true);
    yield this.things(ways, folds);
    yield this.things(this.ways(given, true), folds);
    yield this.things(this.spared(all), folds);
    yield this.things(this.spared(ways), folds);
  }
  // How many pages the place's own rows are: the four, and four to a page after them. What can be done about a danger
  // here is on pages of its own beside them (DangerRows).
  private static pages(page: RestingPage, at: Seats): number {
    return 1 + QuestionPages.counted(at.ways, '').length + Math.ceil(PlaceRest.count(page, at) / QuestionPages.acts);
  }
  // The company's own pages have one row for three acts alike, wherever it stands: what one of them could teach the
  // others had been a row for each lesson and each of them.
  private get own(): Seats {
    return this.alike(this.at.kept.filter(c => PlaceRest.kind(c) === 'yours'), 3)
      .reduce<Seats>((at, f) => this.behind(at, f), this.at);
  }
  // A bed taken of the priestess at one press (Served) had stood beside "Talk to Hadrian", where it is said too, and
  // the row for letting time pass had gone behind More to do here… for want of its place (pufopude's shrine by night).
  // Read of each try, for it may have come off the four there. Of the rest past the four, only such a service goes: any
  // other act of theirs is a row for whoever reads the page, alone or with its like (alike).
  private talked(at: Seats): Seats {
    const { page } = this, rows = new Set([...at.four, ...at.bumped, ...at.kept].map(c => c.id));
    const said = new Set(page.menu.scene.subjects.filter(x => rows.has(`${x.id}#talk`))
      .flatMap(x => Attending.all(x.choices)).filter(c => c.opens !== 'talk').map(c => c.command));
    const there = new Set([...at.bumped, ...at.kept.filter(c => Served.cares(c))]
      .filter(c => !!c.command && said.has(c.command) && !this.stays(c)));
    return { ...at, bumped: at.bumped.filter(c => !there.has(c)), kept: at.kept.filter(c => !there.has(c)) };
  }
  // Whoever the page has just told of, then the first of the rest, where the four leave a place.
  private get filled(): Seats { return this.filling ??= this.fill(); }
  private filling?: Seats;
  private fill(): Seats {
    const { page, at } = this, free = page.room - at.four.length;
    if (free < 1) { return at; }
    return this.off(at, this.near(at, free), near => ({ four: [...at.four, ...near] }));
  }
  private near(at: Seats, places: number): Choice[] {
    const rest = PlaceRest.past(this.page, at).filter(c => at.bumped.includes(c) || at.kept.includes(c));
    const told = this.told.filter(t => !t.thing && rest.includes(t.row)).map(t => t.row);
    return [...told, ...rest.filter(c => !told.includes(c))].slice(0, places);
  }
  private off(at: Seats, rows: readonly Choice[], to: (rows: readonly Choice[]) => Partial<Seats>): Seats {
    return { ...at, bumped: at.bumped.filter(c => !rows.includes(c)), kept: at.kept.filter(c => !rows.includes(c)),
      ...to(rows) };
  }
  // Each of the company to talk to, and what is said to one of them, an act of theirs; of the rest, and of the four
  // where those are given, but what stays there.
  private company(at: Seats, four: readonly Choice[] = []): Seats {
    const { page } = this, us = page.menu.scene.subjects.filter(x => x.kind === 'companion');
    const of = [...four.filter(c => !this.stays(c) && !at.held.includes(c)), ...at.bumped,
      ...at.kept.filter(c => !PlaceRest.apart(c))].filter(c => us.some(x => c.id === `${x.id}#talk`
        || !!c.command && Attending.all(x.choices).some(o => o.command === c.command)) && !page.golden(c));
    return of.length < 2 ? at : this.behind(at, { row: GatheredRow.row(GatheredRow.company, of), of });
  }
  // The rows given their one row's place, the first of theirs.
  private behind(at: Seats, { row, of }: Folded): Seats {
    const [four, bumped, kept] = [at.four, at.bumped, at.kept].map(rows => rows.flatMap(c =>
      (c === of[0] ? [row] : of.includes(c) ? [] : [c])));
    const first = at.four.findIndex(c => of.includes(c));
    return { ...at, four: four!, bumped: bumped!, kept: kept!,
      promoted: first < 0 ? at.promoted : Math.min(at.promoted, first),
      ...GatheredRow.is(row.id) ? { asks: { ...at.asks, [row.id]: of } } : {} };
  }
  // What could fold: several acts alike, of the four or past it; and each thing whose acts are rows of the rest,
  // several of them, and none of the four's, for nothing leads it.
  private folds({ four, held, bumped, kept }: Seats): Folded[] {
    const { frame, menu } = this.page, by = new Map(kept.flatMap(c => (c.command ? [[c.command, c] as const] : [])));
    const looks = menu.scene.subjects.flatMap(x => x.choices).filter(c => ThingAsked.look.test(c.id));
    const things = looks.flatMap(c => {
      const rows = ThingAsked.acts(frame, menu, c), of = rows.flatMap(r => by.get(r.command!) ?? []);
      return of.length < 2 || of.length < rows.length || of.some(a => this.stays(a)) ? []
        : [{ row: ThingAsked.looked(c), of }];
    });
    const not = new Set([...things.flatMap(f => f.of), ...held]);
    return [...things, ...this.alike([...four, ...bumped, ...kept]
      .filter(c => ['things', 'people'].includes(PlaceRest.kind(c)) && !not.has(c)), 2)];
  }
  // Rows of one act of the company's, so many of them at least, that begin with the same words. What the page leads
  // with first may be one: the row of them all says the act, in its place.
  private alike(rows: readonly Choice[], fewest: number): Folded[] {
    const by = Map.groupBy(rows.filter(c => /^\w+\(/.test(c.command ?? '') && !this.page.stays(c)),
      c => c.command!.split('(')[0]!);
    return [...by].flatMap(([act, of]) => (of.length < fewest || of.every(c => c.tone === 'thing')
      || !GatheredRow.shared(of) ? [] : [{ row: GatheredRow.row(GatheredRow.alike(act), of), of }]));
  }
  // The last folded first, so many as make it two pages (all: every one).
  private folded(from: Seats, folds: Folded[], all = false): Seats {
    return folds.toReversed().reduce<Seats>((at, f) => (!all && Gathering.pages(this.page, at) <= 2 ? at
      : this.behind(at, f)), from);
  }
  // More ways… asks for one of the ways it had turned to pages of; or, where it is not on the page, takes a place of
  // the four (WaysRow.laid). all: every way past the four is behind it, else so many as make it two pages, or every
  // one where it has room to ask for them (WaysRow.all).
  private ways(at: Seats | undefined, all = false): Seats | undefined {
    if (!at) { return undefined; }
    const { page } = this, rest = PlaceRest.past(page, at), had = [...at.ways, ...this.goes(at.four)];
    const ways = WaysRow.once([...had, ...this.goes(rest)]).filter(c => !had.includes(c));
    const stays = at.four.filter(c => !this.gives(c, at));
    const every = all || at.ways.length + ways.length <= WaysRow.all;
    const laid = at.ways.length ? { off: [], gathered: [...at.ways,
      ...ways.slice(0, every ? ways.length : Math.max(0, rest.length - QuestionPages.acts))] }
      : WaysRow.laid({ four: at.four, room: page.room, rest, ways: [...had, ...ways], stays,
        onward: this.onward([...at.four, ...rest]) }, all);
    if (!laid) { return this.after(at, ways); }
    const gathered = WaysRow.near(laid.gathered, this.onward(laid.gathered),
      (page.frame.leaf.glance?.onward?.length ?? 0) > WaysRow.most);
    if (!gathered) { return undefined; }
    return this.whole(this.seated(at, laid.off, gathered));
  }
  // The row that asks for these in the place of those of the four it puts off, and the places left filled.
  private seated(at: Seats, off: readonly Choice[], gathered: Choice[]): Seats {
    const { page } = this, row = WaysRow.row(gathered), first = at.four.findIndex(c => off.includes(c));
    const four = at.ways.length ? at.four.map(c => (c.id === WaysRow.id ? row : c))
      : [...at.four.filter(c => !off.includes(c)), row];
    const to = this.off({ ...at, bumped: [...off, ...at.bumped] }, gathered, () => ({ four, ways: [],
      asks: { ...at.asks, [WaysRow.id]: gathered },
      promoted: Math.min(at.promoted, first < 0 ? four.indexOf(row) : first) }));
    return this.off(to, this.near(to, page.room - four.length),
      near => ({ four: four.flatMap(c => (c === row ? [...near, row] : [c])) }));
  }
  // The one row left past the four is no page of its own, where a way among them that nothing leads may be the last
  // behind More ways… for it: Wait… had been turned to alone (OR-13415).
  private whole(at: Seats): Seats {
    const { page } = this, had = at.asks[WaysRow.id]!, way = had.length >= WaysRow.all
      || PlaceRest.past(page, at).length !== 1 || at.four.length < page.room ? undefined
      : this.goes(at.four).findLast(c => this.gives(c, at) && !page.ledFor(3).includes(c) && !this.onward([c]).length);
    if (!way) { return at; }
    const gathered = [...had, way], row = WaysRow.row(gathered);
    const to = { ...at, four: at.four.flatMap(c => (c === way ? [] : c.id === WaysRow.id ? [row] : [c])),
      asks: { ...at.asks, [WaysRow.id]: gathered }, promoted: Math.min(at.promoted, at.four.indexOf(way)) };
    return this.off(to, this.near(to, 1), near => ({ four: [...to.four, ...near] }));
  }
  // More ways… on the page after, first but for whoever has just been told of, where none of the four gives its place;
  // not with a way on not yet taken, which would be three presses off (WaysRow.near).
  private after(at: Seats, ways: Choice[]): Seats | undefined {
    if (this.led !== 'after' || at.four.length < this.page.room || at.four.some(c => this.gives(c, at))
      || ways.length < 2 || this.onward(ways).length) { return undefined; }
    const to = this.off(at, ways, () => ({ asks: { ...at.asks, [WaysRow.id]: ways } }));
    return { ...to, bumped: [WaysRow.row(ways), ...to.bumped] };
  }
  // The four with two of its ways put off, where one of its own is left or the way back is, for More ways… to ask for:
  // so the first page has a place for one of the rest.
  private given(at: Seats): Seats | undefined {
    const { page } = this, ways = this.goes(at.four);
    const off = ways.filter(c => this.gives(c, at)).slice(-2);
    return at.ways.length || off.length < 2 || ways.length + (page.came ? 1 : 0) < 3 ? undefined
      : { ...at, four: at.four.filter(c => !off.includes(c)), bumped: [...off, ...at.bumped],
        promoted: Math.min(at.promoted, at.four.indexOf(off[0]!)) };
  }
  private onward(rows: readonly Choice[]): Choice[] {
    return rows.filter(c => OnwardRows.onward(this.page.frame, c));
  }
  // The ways among them to be gone by at a press.
  private goes(rows: readonly Choice[]): Choice[] {
    return rows.filter(c => PlaceRest.kind(c) === 'ways' && !!c.command && !c.command.startsWith('focus:')
      && !c.children?.length);
  }
  // More to do here… has a place that the four leave empty, else the page after's: what the first page leads with, and
  // each way on it, is worth more than what is behind this. As little as makes it two pages is behind it, or all that
  // may be, and two rows at least; what was folded has its acts there themselves, so that no fold is in another.
  // not: what was among the four, which is never two presses further. Where that row is there already, the next of the
  // rest go behind it with what is there.
  private things(at: Seats | undefined, folds: Folded[], not: readonly Choice[] = []): Seats | undefined {
    if (!at) { return undefined; }
    const { page } = this, rest = PlaceRest.past(page, at), free = at.four.length < page.room && !at.turn;
    const had = at.asks[GatheredRow.things] ?? [], fewest = had.length ? 1 : 2;
    const over = Math.max(fewest, rest.length + (free || had.length ? 0 : 1) - QuestionPages.acts);
    const may = this.last(rest, folds).filter(c => c.id !== GatheredRow.things && !not.includes(c));
    const off = new Set(may.slice(0, over));
    if (off.size < fewest) { return undefined; }
    const waits = at.kept.filter(c => TimeRow.is(c) && rest.some(r => off.has(r) && TimeRow.is(r)));
    const things = rest.filter(c => off.has(c) && !TimeRow.is(c))
      .flatMap(c => folds.find(f => f.row === c)?.of ?? (GatheredRow.is(c.id) ? at.asks[c.id] : undefined) ?? [c])
      .concat(had, TimeRow.asked(waits));
    const row = GatheredRow.row(GatheredRow.things, things), asks = { ...at.asks, [GatheredRow.things]: things };
    const [four, bumped, kept] = [at.four, at.bumped, at.kept].map(rows => rows
      .filter(c => !off.has(c) && !waits.includes(c)).map(c => (c.id === row.id ? row : c)));
    return { ...at, asks, bumped: bumped!, kept: free || had.length ? kept! : [...kept!, row],
      four: free && !had.length ? [...four!, row] : four! };
  }
  // The four without the last thing done there that may give its place, for that row to have it.
  private spared(at: Seats | undefined): Seats | undefined {
    const { page } = this, off = at?.four.findLast(c => PlaceRest.kind(c) === 'things' && this.gives(c, at));
    return !at || !off || at.four.length < page.room ? undefined : { ...at, four: at.four.filter(c => c !== off),
      bumped: [off, ...at.bumped], promoted: Math.min(at.promoted, at.four.indexOf(off)) };
  }
  // What may go behind that row, the first to go first: from the end of the page, what is done at a press and has no
  // mark, and the whole way out, which is the compass's as well; a search, which every room has; what was folded; what
  // the page has just told of; a box, whose look asks further; then what has a mark; and last, letting time pass.
  // Never what stays where it is, nor anybody.
  private last(rest: readonly Choice[], folds: Folded[]): Choice[] {
    const { page } = this, may = rest.filter(c => !this.stays(c)
      && (PlaceRest.kind(c) === 'things' || TimeRow.is(c) || !!page.out && c.command === page.out
        && !this.onward([c]).length)).toReversed();
    const told = new Set(this.told.map(t => t.row));
    return may.map(c => {
      const of = folds.find(f => f.row === c)?.of, marks = Object.values(PlaceMarks.of(page.menu, of ?? [c])).flat();
      return { c, rank: TimeRow.is(c) ? 6 : marks.some(l => l.witnesses.some(w => w.aspects.length > 0)) ? 5 : of ? 2
        : ThingAsked.asks(c) ? 4 : told.has(c) ? 3 : c.does === 'search' ? 1 : 0 };
    }).sort((a, b) => a.rank - b.rank).map(x => x.c);
  }
  // Whom and what the page has just told of, past the four, read once however many ways the place is tried.
  private get told(): Told[] {
    const { page: { frame, menu }, at: { four, bumped, kept } } = this, rest = [...bumped, ...kept];
    return this.telling ??= JustTold.of({ told: frame.told ?? [], subjects: menu.scene.subjects, four, rest,
      marks: PlaceMarks.of(menu, rest) });
  }
  private telling?: Told[];
  // What a client lists by commands for the rows that ask: the acts of each thing whose look has a row, and what may be
  // taken out of a box and left in it (BoxRow: ten things to put in a rotted pack had been listed, and never the wand
  // that lay in it, OR-14061).
  static asked({ frame, menu }: Pick<RestingPage, 'frame' | 'menu'>, rows: readonly Choice[]): Choice[] {
    return rows.filter(c => ThingAsked.asks(c) && ThingAsked.look.test(c.id)).flatMap(c =>
      BoxRow.all(frame, menu, c.id) ?? Attending.all(ThingAsked.opener(menu, c.id)?.children ?? []));
  }
}
