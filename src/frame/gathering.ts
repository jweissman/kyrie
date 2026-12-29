import type { Choice } from '../presentation/choice-list';
import type { Leaf } from '../presentation/fold';
import { Attending } from '../presentation/attending';
import type { Seats } from './four-seats';
import { JustTold } from './just-told';
import { PlaceMarks } from './place-marks';
import { PlaceRest } from './place-rest';
import { QuestionPages } from './question-pages';
import type { RestingPage } from './resting-page';
import { ThingAsked } from './thing-asked';
import { ThingsRow } from './things-row';
import { WaysRow } from './ways-row';

// A thing of several acts with a row for each past the four, and the one row, its look, that would ask for them.
interface Folded { look: Choice; acts: Choice[] }

// A place at rest is two pages at most (DR-510, OR-13284, OR-13261). Where its rows would be more, what they are
// gathered behind is tried in order, the least first: the acts of a thing, which stand each on the page where there is
// room for them (OR-11130), behind the thing's one look; the ways the first page does not lead with, behind More ways…
// (WaysRow); what there is to do here, as little of it as does, behind More to do here… (ThingsRow); and the last two
// together. A place that none of them makes two keeps its flat pages (OR-7989).
export class Gathering {
  private constructor(private readonly page: RestingPage, private readonly at: Seats) {}
  // None while a speaker's rest is asked for among the four, nor beside a danger, whose acts have pages of their own.
  static of(page: RestingPage, at: Seats): Seats {
    if (page.reserved || at.danger.length || this.two(page, at)) { return at; }
    for (const to of new Gathering(page, at).tried()) {
      if (to && this.two(page, to)) { return to; }
    }
    return at;
  }
  // Each try, worked out only as it is come to.
  private *tried(): Generator<Seats | undefined> {
    const { at, folds } = this;
    yield this.folded(folds);
    yield this.ways(at);
    yield this.ways(this.folded(folds));
    yield this.things(this.folded(folds, true), folds);
    yield this.things(this.ways(this.folded(folds, true), true), folds);
  }
  // Whether the place's own rows are two pages at most: the four, and three beside Back.
  private static two(page: RestingPage, at: Seats): boolean {
    return QuestionPages.counted(at.ways, '').length
      + Math.ceil(PlaceRest.past(page, at).length / QuestionPages.acts) <= 1;
  }
  // Each thing whose acts are rows of the rest, several of them, and none of the four's: nothing leads it.
  private get folds(): Folded[] {
    const { kept } = this.at, by = new Map(kept.flatMap(c => (c.command ? [[c.command, c] as const] : [])));
    const { frame, menu } = this.page;
    return menu.scene.subjects.flatMap(x => x.choices).filter(c => ThingAsked.look.test(c.id)).flatMap(c => {
      const rows = ThingAsked.acts(frame, menu, c), acts = rows.flatMap(r => by.get(r.command!) ?? []);
      return acts.length < 2 || acts.length < rows.length || acts.some(a => this.page.stays(a)) ? []
        : [{ look: ThingAsked.looked(c), acts }];
    });
  }
  // The last things folded first, so many as make it two pages (all: every one).
  private folded(folds: Folded[], all = false): Seats {
    return folds.toReversed().reduce<Seats>((at, { look, acts }) => (!all && Gathering.two(this.page, at) ? at
      : { ...at, kept: at.kept.flatMap(c => (c === acts[0] ? [look] : acts.includes(c) ? [] : [c])) }), this.at);
  }
  // More ways… asks for one of the ways it had turned to pages of; or, where it is not on the page, takes a place of
  // the four (WaysRow.laid). all: every way past the four is behind it, else so many as make it two pages.
  private ways(at: Seats, all = false): Seats | undefined {
    const { page } = this, rest = PlaceRest.past(page, at), ways = this.goes(rest);
    const laid = at.ways.length ? { off: [], gathered: [...at.ways,
      ...ways.slice(0, all ? ways.length : Math.max(0, rest.length - QuestionPages.acts))] }
      : WaysRow.laid({ four: at.four, room: page.room, rest, ways: [...this.goes(at.four), ...ways],
        stays: at.four.filter(c => page.stays(c) || at.held.includes(c)) }, all);
    if (!laid) { return undefined; }
    const { off, gathered } = laid, row = WaysRow.row(gathered), first = at.four.findIndex(c => off.includes(c));
    const four = at.ways.length ? at.four.map(c => (c.id === WaysRow.id ? row : c))
      : [...at.four.filter(c => !off.includes(c)), row];
    return { ...at, four, gathered, ways: [], bumped: [...off, ...at.bumped].filter(c => !gathered.includes(c)),
      kept: at.kept.filter(c => !gathered.includes(c)),
      promoted: Math.min(at.promoted, first < 0 ? four.indexOf(row) : first) };
  }
  // The ways among them to be gone by at a press.
  private goes(rows: readonly Choice[]): Choice[] {
    return rows.filter(c => PlaceRest.kind(c) === 'ways' && !!c.command && !c.command.startsWith('focus:')
      && !c.children?.length);
  }
  // More to do here… has a place that the four leave empty, else the page after's: what the first page leads with, and
  // each way on it, is worth more than what is behind this. As little as makes it two pages is behind it, and two rows
  // at least; a thing folded to its look has its acts there themselves, so that no fold is in another.
  private things(at: Seats | undefined, folds: Folded[]): Seats | undefined {
    if (!at) { return undefined; }
    const { page } = this, rest = PlaceRest.past(page, at), free = at.four.length < page.room;
    const over = Math.max(2, rest.length + (free ? 0 : 1) - QuestionPages.acts);
    const off = new Set(this.last(at, rest, folds).slice(0, over));
    if (off.size < over) { return undefined; }
    const things = rest.filter(c => off.has(c)).flatMap(c => folds.find(f => f.look === c)?.acts ?? [c]);
    const row = ThingsRow.row(things), left = { bumped: at.bumped.filter(c => !off.has(c)),
      kept: at.kept.filter(c => !off.has(c)) };
    return { ...at, ...left, things, ...free ? { four: [...at.four, row] } : { kept: [...left.kept, row] } };
  }
  // What may go behind that row, the first to go first: from the end of the page, what is done at a press and has no
  // mark; a search, which every room has; a thing folded; what the page has just told of; a box, whose look asks
  // further; then what has a mark. Never what stays where it is, nor anybody.
  private last(at: Seats, rest: readonly Choice[], folds: Folded[]): Choice[] {
    const { page } = this, may = rest.filter(c => PlaceRest.kind(c) === 'things' && !page.stays(c)).toReversed();
    const marks: Record<string, Leaf[]> = PlaceMarks.of(page.menu, may);
    const told = new Set(JustTold.of({ told: page.frame.told ?? [], subjects: page.menu.scene.subjects, four: at.four,
      rest, marks }).map(t => t.row));
    return may.map(c => ({ c, rank: (marks[c.id] ?? []).some(l => l.witnesses.some(w => w.aspects.length > 0)) ? 5
      : folds.some(f => f.look === c) ? 2 : ThingAsked.asks(c) ? 4 : told.has(c) ? 3 : c.does === 'search' ? 1 : 0 }))
      .sort((a, b) => a.rank - b.rank).map(x => x.c);
  }
  // What a client lists by commands for the rows that ask: the acts of each thing whose look has a row.
  static asked(page: Pick<RestingPage, 'menu'>, rows: readonly Choice[]): Choice[] {
    return rows.filter(c => ThingAsked.asks(c) && ThingAsked.look.test(c.id))
      .flatMap(c => Attending.all(ThingAsked.opener(page.menu, c.id)?.children ?? []));
  }
}
