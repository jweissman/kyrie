import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import { Attending } from '../presentation/attending';
import { Typography } from '../presentation/typography';
import type { MenuNode } from './menu-tree';
import { QuestionPages } from './question-pages';
import { WayBack } from './way-back';

// The first page's rows as they are laid: the four, those put off it, the rest, and how many of the four stand as the
// offer has them.
export interface Laid { four: Choice[]; bumped: Choice[]; kept: Choice[]; promoted: number }
// What the page is laid by: how many rows it has for acts; of the four, which never give way (the aim's gold, a
// danger), which are the aim's gold, which go by a way on, the whole way out (Compass), and what the page leads with
// first; the ways on the page has no row for; and the page More ways… turns to, after any others a counted row does
// (DangerRows).
interface Laying { room: number; stays: readonly Choice[]; golden: readonly Choice[]; onward: readonly Choice[];
  out: Choice | undefined; first: Choice | undefined; ways: Choice[]; page: number }

// Each open way on not yet taken (LeadsOn.onward) has its place on the first page, within its four rows (DR-267;
// OR-10864): its own row, where one row can give way to it; else one counted row, More ways…, which names them and
// turns to them.
export class OnwardRows {
  static readonly id = 'place:kind:ways';
  // Whether a row goes by one of the ways on.
  static onward(frame: Pick<Frame, 'leaf'>, c: Choice): boolean {
    return !!frame.leaf.glance?.onward?.some(id => c.id === id || WayBack.under(c, id));
  }
  // The way all the way out (Compass), a row of its own beside the single step back, for both can be needed
  // (OR-10337): in place of the last of the four that may give it (stays: the aim's gold, whoever has something new).
  static out(at: Laid, out: string | undefined, stays: (c: Choice) => boolean): Laid {
    const exit = out && at.bumped.find(c => c.command === out);
    const put = exit ? at.four.findLastIndex(c => !stays(c)) : -1;
    return !exit || put < 0 ? at : { ...at, four: [...at.four.filter((_, i) => i !== put), exit],
      bumped: [at.four[put]!, ...at.bumped.filter(c => c !== exit)], promoted: Math.min(at.promoted, put) };
  }
  // The rows of the ways on that none of these goes by.
  static missing(frame: Pick<Frame, 'leaf'>, menu: MenuNode, shown: Choice[]): Choice[] {
    const had = new Set(shown.map(c => c.command));
    return (frame.leaf.glance?.onward ?? []).filter(id => !shown.some(c => c.id === id || WayBack.under(c, id)))
      .flatMap(id => WayBack.going(menu, id) ?? this.risked(menu, id) ?? []).filter(c => !had.has(c.command));
  }
  // A way gone by only at a risk, by the act that takes it.
  private static risked(menu: MenuNode, id: string): Choice | undefined {
    return Attending.all(menu.choices).find(c => WayBack.under(c, id) && !!c.command && !c.disabled);
  }
  // on: the ways the row More ways… turns to, on a page of their own. One row gives its place to them, and others
  // only while the page turned to has not room for the rest, so that none is further than two presses.
  static laid(at: Laid, by: Laying): Laid & { on: Choice[] } {
    const four = [...at.four], put: Choice[] = [];
    let { ways } = by;
    while (four.length + ways.length > by.room && !(put.length && this.fits(ways.length, by.room - four.length))) {
      const c = this.gives(four, by);
      if (!c) { break; }
      four.splice(four.indexOf(c), 1);
      put.unshift(c);
      ways = by.onward.includes(c) ? [c, ...ways] : ways;
    }
    const seats = by.room - four.length, own = ways.length <= seats ? ways : ways.slice(0, Math.max(0, seats - 1));
    if (!by.ways.length || !seats) { return { ...at, on: [] }; }
    const on = ways.slice(own.length), end = by.out && four.at(-1) === by.out ? four.length - 1 : four.length;
    const taken = new Set(ways.map(c => c.command));
    const more = on.length ? [this.more(on, by.page)] : [];
    return { four: [...four.slice(0, end), ...own, ...more, ...four.slice(end)], on,
      bumped: [...put, ...at.bumped].filter(c => !taken.has(c.command)),
      kept: at.kept.filter(c => !taken.has(c.command)),
      promoted: put.reduce((n, c) => Math.min(n, at.four.indexOf(c)), Math.min(at.promoted, end)) };
  }
  // Whether so many ways have a place on so many rows, the last of them turning to a page of their own.
  private static fits(ways: number, seats: number): boolean {
    return ways <= seats || (seats > 0 && ways - (seats - 1) <= QuestionPages.acts);
  }
  // What gives its place: the last row that may, and is no way on; else one of the ways on, which goes with the
  // others; else the whole way out, for it is a lens away; and last of all what the page leads with first. Never the
  // aim's gold, the way out or not: hurt, beside a prize and somebody bitten, a company was led out to a bed by a row
  // the page did not draw, nothing on it gold and nothing said (vomogisa and winonage, 30 December; OR-13729).
  private static gives(four: readonly Choice[], { stays, golden, onward, out, first }: Laying): Choice | undefined {
    const may = four.filter(c => c !== out && !stays.includes(c) && !onward.includes(c));
    return may.findLast(c => c !== first)
      ?? four.findLast(c => c !== out && onward.includes(c) && !golden.includes(c))
      ?? four.find(c => c === out && !golden.includes(c))
      ?? may[0];
  }
  private static more(on: Choice[], page: number): Choice {
    return { id: this.id, label: 'More ways…', tone: 'way', command: `focus:page:${page}`, note: this.named(on) };
  }
  // The ways such a row turns to, each named by where it goes.
  static named(ways: readonly Choice[]): string {
    return ways.map(c => Typography.plain(c.label).replace(/^To /, '').split(' — ')[0]!).join(', ');
  }
}
