import type { Choice } from '../presentation/choice-list';
import { Attending } from '../presentation/attending';
import { Served } from '../presentation/served';
import type { Seats } from './four-seats';
import { GatheredRow } from './gathered-row';
import { JustTold, type Told } from './just-told';
import { OnwardRows } from './onward-rows';
import { PlaceMarks } from './place-marks';
import { PlaceRest } from './place-rest';
import { QuestionPages } from './question-pages';
import type { RestingPage } from './resting-page';
import { ThingAsked } from './thing-asked';
import { TimeRow } from './time-row';
import { WaysRow } from './ways-row';

// Several rows of the rest, and the one that would ask for them: a thing's look, or a row of its own (GatheredRow).
interface Folded { row: Choice; of: Choice[] }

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
  private constructor(private readonly page: RestingPage, private readonly at: Seats) {}
  // None while a speaker's rest is asked for among the four, nor over the moves of what the company is engaged in (the
  // third answer to a chalked riddle had been a page off, OR-6160). Where none makes it two, the one of fewest pages.
  static of(page: RestingPage, seats: Seats): Seats {
    const at = new Gathering(page, seats).own, { screen } = page.frame;
    if (page.reserved || (screen.engaged && !screen.warned) || this.pages(page, at) <= 2) { return at; }
    const g = new Gathering(page, new Gathering(page, at).talked(at));
    let least = at;
    for (const from of [g.company(g.filled), g.company(g.filled, at.four)]) {
      for (const by of g.tried(from)) {
        const to = by && g.talked(by);
        if (to && this.pages(page, to) < this.pages(page, least)) { least = to; }
        if (this.pages(page, least) <= 2) { return least; }
      }
    }
    return least;
  }
  // What no other row is put in place of: what stays among the four, and what the page leads with first, which is on its
  // first page as itself. At a village's gate the set-out for an aim, the one way among the four, was behind More ways…
  // (OR-13431); so was the buyer of what the company had come home with (OR-13445).
  private stays(c: Choice): boolean { return this.page.stays(c) || c === this.page.led[0]?.[0]; }
  // Each try, worked out only as it is come to.
  private *tried(us: Seats): Generator<Seats | undefined> {
    yield this.filled;
    yield us;
    const folds = this.folds(us), all = this.folded(us, folds, true);
    yield this.folded(us, folds);
    yield this.ways(us);
    yield this.ways(all);
    yield this.ways(this.given(us));
    yield this.ways(this.given(all));
    yield this.things(all, folds);
    yield this.things(this.ways(all, true), folds);
    yield this.things(this.ways(this.given(all), true), folds);
    yield this.things(this.spared(all), folds);
    yield this.things(this.spared(this.ways(all, true)), folds);
  }
  // How many pages the place's own rows are: the four, and three to a page beside Back. What can be done about a danger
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
  private get filled(): Seats {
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
      ...at.kept.filter(c => !PlaceRest.apart(c))].filter(c => !page.golden(c) && us.some(x => c.id === `${x.id}#talk`
        || !!c.command && Attending.all(x.choices).some(o => o.command === c.command)));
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
  // Rows of one act of the company's, so many of them at least, that begin with the same words.
  private alike(rows: readonly Choice[], fewest: number): Folded[] {
    const by = Map.groupBy(rows.filter(c => /^\w+\(/.test(c.command ?? '') && !this.stays(c)),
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
  // the four (WaysRow.laid). all: every way past the four is behind it, else so many as make it two pages.
  private ways(at: Seats | undefined, all = false): Seats | undefined {
    if (!at) { return undefined; }
    const { page } = this, rest = PlaceRest.past(page, at), ways = this.goes(rest);
    const stays = at.four.filter(c => this.stays(c) || at.held.includes(c));
    const laid = at.ways.length ? { off: [], gathered: [...at.ways,
      ...ways.slice(0, all ? ways.length : Math.max(0, rest.length - QuestionPages.acts))] }
      : WaysRow.laid({ four: at.four, room: page.room, rest, ways: [...this.goes(at.four), ...ways], stays,
        onward: this.onward([...at.four, ...rest]) }, all);
    const gathered = laid && WaysRow.near(laid.gathered, this.onward(laid.gathered),
      (page.frame.leaf.glance?.onward?.length ?? 0) > WaysRow.most);
    if (!laid || !gathered) { return undefined; }
    const { off } = laid, row = WaysRow.row(gathered), first = at.four.findIndex(c => off.includes(c));
    const four = at.ways.length ? at.four.map(c => (c.id === WaysRow.id ? row : c))
      : [...at.four.filter(c => !off.includes(c)), row];
    const to = this.off({ ...at, bumped: [...off, ...at.bumped] }, gathered, () => ({ four, ways: [],
      asks: { ...at.asks, [WaysRow.id]: gathered },
      promoted: Math.min(at.promoted, first < 0 ? four.indexOf(row) : first) }));
    return this.off(to, this.near(to, page.room - four.length),
      near => ({ four: four.flatMap(c => (c === row ? [...near, row] : [c])) }));
  }
  // The four with two of its ways put off, where one of its own is left or the way back is, for More ways… to ask for:
  // so the first page has a place for one of the rest.
  private given(at: Seats): Seats | undefined {
    const { page } = this, ways = this.goes(at.four);
    const off = ways.filter(c => !this.stays(c) && !at.held.includes(c)).slice(-2);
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
  private things(at: Seats | undefined, folds: Folded[]): Seats | undefined {
    if (!at) { return undefined; }
    const { page } = this, rest = PlaceRest.past(page, at), free = at.four.length < page.room;
    const over = Math.max(2, rest.length + (free ? 0 : 1) - QuestionPages.acts);
    const off = new Set(this.last(rest, folds).slice(0, over));
    if (off.size < 2) { return undefined; }
    const waits = at.kept.filter(c => TimeRow.is(c) && rest.some(r => off.has(r) && TimeRow.is(r)));
    const things = rest.filter(c => off.has(c) && !TimeRow.is(c))
      .flatMap(c => folds.find(f => f.row === c)?.of ?? [c]).concat(TimeRow.asked(waits));
    const row = GatheredRow.row(GatheredRow.things, things);
    const kept = at.kept.filter(c => !off.has(c) && !waits.includes(c));
    return { ...at, bumped: at.bumped.filter(c => !off.has(c)), kept: free ? kept : [...kept, row],
      four: free ? [...at.four, row] : at.four, asks: { ...at.asks, [GatheredRow.things]: things } };
  }
  // The four without the last thing done there that may give its place, for that row to have it.
  private spared(at: Seats | undefined): Seats | undefined {
    const { page } = this, off = at?.four.findLast(c => PlaceRest.kind(c) === 'things' && !this.stays(c)
      && !at.held.includes(c));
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
  // What a client lists by commands for the rows that ask: the acts of each thing whose look has a row.
  static asked(page: Pick<RestingPage, 'menu'>, rows: readonly Choice[]): Choice[] {
    return rows.filter(c => ThingAsked.asks(c) && ThingAsked.look.test(c.id))
      .flatMap(c => Attending.all(ThingAsked.opener(page.menu, c.id)?.children ?? []));
  }
}
