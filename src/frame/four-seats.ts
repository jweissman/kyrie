import type { Choice } from '../presentation/choice-list';
import { ApartRows } from './apart-rows';
import { DangerRows } from './danger-rows';
import { Gathering } from './gathering';
import { LockRow } from './lock-row';
import { OnwardRows, type Laid } from './onward-rows';
import { PlaceRest } from './place-rest';
import { Pulled } from './pulled';
import type { Page } from './question-pages';
import type { RestingPage } from './resting-page';
import { WayBack } from './way-back';
import { WaysRow } from './ways-row';

// The page's rows as the passes leave them: the four, those put off them, the rest, how many of the four stand as the
// offer has them (Laid); what is given to a danger here, which gives its place to nothing (held), and the pages its
// counted row turns to (danger); the ways on that More ways… turns to (ways); and, where the place has more rows than
// two pages hold, by the id of each row that asks for others, the rows it asks for one of (asks: Gathering). turn: one
// place of the four is the turn's to the rest, and no row fills it.
export interface Seats extends Laid { held: Choice[]; danger: Page[]; ways: Choice[]; asks: Record<string, Choice[]>;
  turn?: true }
// One rule of who sits: its name, and the seats as it leaves them, given them as the last left them.
export interface SeatPass { readonly name: string; of(at: Seats, page: RestingPage): Seats }
type PassName = 'came' | 'apart' | 'beside' | 'cut' | 'gilt' | 'begun' | 'next' | 'out' | 'danger' | 'prized'
  | 'works' | 'onward' | 'leaves' | 'gathered' | 'turned' | 'dying' | 'locks';

// Which rows have the resting page's four places, by one rule after another over the engine's offer (DR-429). Each
// knows what it seats and what never gives way to it, and nothing of the others; a new claim on the four is a name in
// the list, with why it stands where it does.
export class FourSeats {
  // First what the offer is without what has a place already (the way back), and without two rows of one intention;
  // then it is cut to the page's room, the rest is known, and what is done to one lock is one row. After that every
  // pass takes one place for a claim, a later claim over an earlier one's: the aim's step, an act begun here, what
  // pulls next, the way out, then a danger
  // here, a prize seen here, the act that opens a way from here, and each way on, which counts what is left; then,
  // where after all of them no row leaves the place, one that does; then, when what is past them is known, what a
  // place of more rows than two pages hold gathers; then a place for the turn to what is past them; and over all
  // of it, the answers to somebody dying here.
  static readonly passes: readonly SeatPass[] = this.named('came', 'apart', 'beside', 'cut', 'locks', 'gilt', 'begun',
    'next', 'out', 'danger', 'prized', 'works', 'onward', 'leaves', 'gathered', 'turned', 'dying');
  static of(page: RestingPage): Seats {
    const four = page.led.map(r => r[0]!);
    return this.passes.reduce<Seats>((at, pass) => pass.of(at, page),
      { four, bumped: [], kept: [], promoted: four.length, held: [], danger: [], ways: [], asks: {} });
  }
  // The way back out of the offer, for it is the page's own last row.
  static came(at: Seats, page: RestingPage): Seats {
    const { offered, same } = WayBack.last(page.frame, at.four, page.came, c => page.golden(c));
    return { ...at, four: offered, promoted: same };
  }
  // The four are four different things to do (ApartRows): the second of an intention gives its place.
  static apart(at: Seats, page: RestingPage): Seats {
    const four = ApartRows.of(at.four, page.reasoned, { room: page.room, stays: page.stays.bind(page) });
    return four === at.four ? at
      : { ...at, four, promoted: Math.min(at.promoted, four.findIndex((c, i) => c !== at.four[i])) };
  }
  // The other acts of a thing led with, in what places are left (OR-11130).
  static beside(at: Seats, page: RestingPage): Seats {
    const others = page.led.flatMap(r => r.slice(1)).slice(0, Math.max(0, page.room - at.four.length));
    return { ...at, four: [...at.four, ...others] };
  }
  // The four are so many as the page has room for, the others put off; and the rest is every other row of the place.
  // The last are put off, but where whoever has something new to say is one of them (RestingPage.word): then the last
  // that may give their places before it (RestingPage.before).
  static cut(at: Seats, page: RestingPage): Seats {
    const { four } = at, { room, word } = page, last = four.slice(room);
    const may = four.filter(c => !page.stays(c) && page.before(c));
    const put = word && last.includes(word) && may.length >= last.length ? may.slice(-last.length) : last;
    return { ...at, four: four.filter(c => !put.includes(c)), bumped: put, kept: PlaceRest.kept(page, four),
      promoted: Math.min(room, at.promoted, put[0] ? four.indexOf(put[0]) : room) };
  }
  // Every way of getting one barred door open is behind the one row that names it (LockRow).
  static locks(at: Seats, page: RestingPage): Seats { return LockRow.folded(at, page); }
  // The aim's next step among the four (doc/design/menu-items.md rule 4: "the urgent first, then the aim's next step"):
  // with the rest a lens away and no page turned on to it, a row of the rest that bears the aim's gold, where none of
  // the four does nor the way back, takes the last of the four's places, after the offer's own (the page draws the
  // offer's, promoted, and then the question's rows after them), the one it displaces the rest's. So does its way at
  // a risk where the page says that this is all it has, with a page turned on to the rest or none (RestingPage.aims).
  static gilt(at: Seats, page: RestingPage): Seats {
    const { came, room } = page;
    if ((came && page.golden(came)) || room < 1 || at.four.some(c => page.aims(c))) { return at; }
    const off = [...at.bumped, ...at.kept.filter(c => !PlaceRest.apart(c))];
    const step = (page.lensed ? off.find(c => page.golden(c)) : undefined) ?? off.find(c => page.risked(c));
    if (!step) { return at; }
    const last = at.four.findLastIndex(c => page.before(c)), full = at.four.length >= room;
    const put = !full ? room : last < 0 ? at.four.findIndex(c => c === page.word) : last;
    return { ...at, four: [...at.four.filter((_, i) => i !== put), step],
      bumped: [...at.four.slice(put, put + 1), ...at.bumped.filter(c => c !== step)],
      kept: at.kept.filter(c => c !== step), promoted: Math.min(put, at.four.length, at.promoted) };
  }
  // An act the company has begun here, until it is done or left (OR-13284): before every row that may give its place,
  // after the aim's gold and what will not wait.
  static begun(at: Seats, page: RestingPage): Seats {
    const acts = [...at.four, ...at.bumped, ...at.kept].filter(c => page.begun(c)).slice(0, page.room);
    const others = at.four.filter(c => !acts.includes(c)), may = others.findIndex(c => !page.stays(c));
    const head = may < 0 ? others.length : may, over = Math.max(0, others.length + acts.length - page.room);
    const put = over ? others.filter(c => !page.stays(c)).slice(-over) : [];
    if (!acts.length || put.length < over) { return at; }
    const four = [...others.slice(0, head), ...acts, ...others.slice(head)].filter(c => !put.includes(c));
    const same = four.findIndex((c, i) => c !== at.four[i]);
    return { ...at, four, bumped: [...put, ...at.bumped.filter(c => !acts.includes(c))],
      kept: at.kept.filter(c => !acts.includes(c)), promoted: same < 0 ? at.promoted : Math.min(at.promoted, same) };
  }
  // What pulls next once an aim is seen through (Pulled).
  static next(at: Seats, page: RestingPage): Seats {
    return { ...at, ...Pulled.placed(page.frame, page.all, at,
      { room: page.room, stays: at.four.filter(c => page.stays(c)) }) };
  }
  // The whole way out beside the one step back, where the rest is a lens away (OnwardRows.out).
  static out(at: Seats, page: RestingPage): Seats {
    return !page.lensed || page.out === page.came?.command ? at
      : { ...at, ...OnwardRows.out(at, page.out, c => page.aims(c) || c === page.word) };
  }
  // Whoever here means the company harm (DangerRows), over every claim but the aim's.
  static danger(at: Seats, page: RestingPage): Seats {
    const { on, ...laid } = DangerRows.laid(page.frame, page.menu, at, { room: page.room, came: page.came,
      golden: at.four.filter(c => page.aims(c)), mine: at.kept.filter(c => PlaceRest.kind(c) === 'yours') });
    return { ...at, ...laid, danger: on };
  }
  // A prize seen in a room of a site keeps a place, or is given one, that no way on takes after it (OR-13261: a wand of
  // lightning lay on the second page of its cave, whose first was the ways on alone): one of the four's, else a way's,
  // where the company can leave by another, else the last that may give its own. None beside a danger, met first.
  static prized(at: Seats, page: RestingPage): Seats { return this.kept(at, page, c => page.prize(c)); }
  // So does the one act of a site's place that opens a way from it, where it has one: the floor of a forge turned by a
  // lever, and on a first coming the four were the bridges it had joined already, and the lever only in the words.
  static works(at: Seats, page: RestingPage): Seats { return this.kept(at, page, c => page.works(c)); }
  private static kept(at: Seats, page: RestingPage, is: (c: Choice) => boolean): Seats {
    const { four, bumped, kept, promoted } = at, had = page.within ? four.find(is) : undefined;
    if (!page.within || had || at.danger.length || at.held.length || ![...bumped, ...kept].some(is)) {
      return had ? { ...at, held: [...at.held, had] } : at;
    }
    const act = PlaceRest.past(page, at).find(is)!, ways = four.filter(c => page.leaves(c));
    const full = four.length >= page.room, may = full ? four.filter(c => !page.stays(c)) : [];
    const put = may.findLast(c => ways.includes(c) && ways.length + (page.came ? 1 : 0) > 1)
      ?? may.findLast(c => !ways.includes(c));
    return full && !put ? at : { ...at, four: [...four.filter(c => c !== put), act], held: [act],
      bumped: [...put ? [put] : [], ...bumped.filter(c => c !== act)], kept: kept.filter(c => c !== act),
      promoted: Math.min(promoted, put ? four.indexOf(put) : four.length) };
  }
  // Each open way on not yet taken has its place among them (OR-10864, OnwardRows). first: what the page leads with
  // first (the ward to raise before the stair had been led, and stood on no first page: OR-11128). A prize gives its
  // own only where a way on would else have none.
  static onward(at: Seats, page: RestingPage): Seats {
    const { frame, menu, room, came, out } = page, { four } = at;
    const [held, none] = [at.held, []].map(held => OnwardRows.laid(at, { room, first: page.led[0]?.[0],
      stays: four.filter(c => held.includes(c) || page.stays(c)), golden: four.filter(c => page.aims(c)),
      onward: four.filter(c => OnwardRows.onward(frame, c)), out: four.find(c => !!out && c.command === out),
      page: at.danger.length + 1, ways: OnwardRows.missing(frame, menu, [...four, ...came ? [came] : []]) }));
    const { on, ...laid } = held!.four === four ? none! : held!;
    return { ...at, ...laid, ways: on };
  }
  // One of the page's own rows leaves the place (OR-11698: at Wrayford's Market Cross the printed sheet was the one
  // row, and all twelve ways were the ways lens's): the first way with a reason to be taken, else the first there is,
  // as the last of the four, where no way back stands there (a place of streets, come to by any of them) and nothing
  // before it has seated one; with the rest a lens away alone, and never over the moves of what the company is
  // engaged in.
  static leaves(at: Seats, page: RestingPage): Seats {
    const { frame: { screen }, came, room } = page, { four } = at;
    if (!page.lensed || came || (screen.engaged && !screen.warned) || four.some(c => page.leaves(c))) { return at; }
    const way = [...at.bumped, ...page.reasoned, ...at.kept].find(c => page.leaves(c));
    const put = four.length < room ? four.length : four.findLastIndex(c => !page.stays(c));
    if (!way || put < 0) { return at; }
    return { ...at, four: [...four.filter((_, i) => i !== put), way], promoted: Math.min(at.promoted, put),
      bumped: at.bumped.filter(c => c !== way),
      kept: [...four.slice(put, put + 1), ...at.kept.filter(c => c !== way)] };
  }
  // The rows of a place that would else be three pages, behind as few that ask for them as make it two (Gathering).
  static gathered(at: Seats, page: RestingPage): Seats { return Gathering.of(page, at); }
  // A place among the four for the turn to the rest, which the ways give (Gathering.turned).
  static turned(at: Seats, page: RestingPage): Seats { return Gathering.turned(page, at); }
  // Whoever is dying here and waits on an answer has every answer to them on the page, and the ways are behind the
  // fourth row, the aim's with them: one of three had been a page off, and two ways out before it. The ways are
  // had at a press, and what else there is here a page on.
  static dying(at: Seats, page: RestingPage): Seats {
    const owed = page.owed.slice(0, page.room - 1);
    if (!owed.length) { return at; }
    const { [WaysRow.id]: behind = [], ...asks } = at.asks, not = new Set([...owed.map(c => c.command), undefined]);
    const four = at.four.filter(c => c.id !== WaysRow.id && !not.has(c.command));
    const rest = [...four, ...behind, ...at.ways, ...at.bumped, ...at.kept].filter(c => !not.has(c.command));
    const ways = WaysRow.once(rest.filter(c => page.leaves(c) && !c.command!.startsWith('focus:')));
    const row = ways.length < WaysRow.fewest ? ways : [WaysRow.row(ways)], off = new Set([...owed, ...ways]);
    return { four: [...owed, ...row], promoted: 0, held: owed, danger: [], ways: [],
      bumped: [...four.filter(c => !off.has(c)), ...at.bumped.filter(c => !off.has(c))],
      kept: at.kept.filter(c => !off.has(c) && !not.has(c.command)),
      asks: ways.length < WaysRow.fewest ? asks : { ...asks, [WaysRow.id]: ways } };
  }
  private static named(...names: PassName[]): SeatPass[] {
    return names.map(name => ({ name, of: this[name].bind(this) }));
  }
}
