import type { Choice } from '../presentation/choice-list';
import { OnwardRows } from './onward-rows';
import { QuestionPages } from './question-pages';

// The place as it stands before its ways are gathered: the four, how many rows the page has for acts, every row past
// them in the order the rest has it (its one row for time among them), which of those are ways to be gone by at a
// press, which of the four never give way, and which are ways on not yet taken, which the page has or names
// (OnwardRows).
interface Standing { four: readonly Choice[]; room: number; rest: readonly Choice[]; ways: readonly Choice[];
  stays: readonly Choice[]; onward: readonly Choice[] }

// A place of more rows than two pages hold has the ways its first page does not lead with behind one row of that page,
// More ways…, which names them and asks for one of them in place of the four (DR-510, OR-13284: the green of a
// village, seven ways from it, had been four pages, the last of them turned to for the smithy). So every row of the
// place is one press from its first page, and no fold is inside another. When it is laid, and beside what, is
// Gathering's.
// Every one of them where they fit, never some behind it and the rest on the second page: with the gate and the smithy
// behind More ways…, the road out had been under "Ways and time ›", the row below it (OR-13415).
export class WaysRow {
  static readonly id = OnwardRows.id;
  // Asked for on two pages where that will do: two and More…, then three.
  static readonly most = 2 * QuestionPages.acts - 1;
  // And on three where a third takes the last of them off the page after: a village's green has six past its first page
  // (its smithy, church, gate and woods, and the two ways out of it).
  static readonly all = 3 * QuestionPages.acts - 2;
  private static readonly fewest = 2;
  // off: the row of the four that gives its place to this one, where none is free; gathered: the ways behind it, every
  // one past the four where they fit or where the ways alone would not make the place two pages (all: Gathering), else
  // so many as do.
  static laid({ four, room, rest, ways, stays, onward }: Standing, all = false):
    { off: Choice[]; gathered: Choice[] } | undefined {
    if (rest.length <= QuestionPages.acts) { return undefined; }
    const may = four.length < room ? [] : four.filter(c => !stays.includes(c));
    const off = may.findLast(c => ways.includes(c)) ?? may.at(-1);
    // What the first page has places for beside this row, it takes from the rest.
    const spare = Math.max(0, room - four.length - 1);
    const wants = Math.max(this.fewest, rest.length + (off ? 1 : 0) - spare - QuestionPages.acts);
    const past = [...off ? [off] : [], ...rest].filter(c => ways.includes(c));
    if ((four.length >= room && !off) || past.length < this.fewest) { return undefined; }
    return all ? { off: off ? [off] : [], gathered: past } : wants > this.most || past.length < wants ? undefined
      : { off: off ? [off] : [],
        gathered: past.length <= this.all ? past : past.filter((c, i) => i < wants || onward.includes(c)) };
  }
  // Each way once, by its first row: one gone by at a risk is a row for each who could go first, and the roof-garden
  // named three times over had put Mistress Hollin's attic a page further off (tazegoze's cleric, OR-13415).
  static once(rows: readonly Choice[]): Choice[] {
    const ways = new Map<string, Choice>();
    for (const c of rows) { const way = c.id.split('/')[0]!; if (!ways.has(way)) { ways.set(way, c); } }
    return [...ways.values()];
  }
  // These with the ways on not yet taken first, on the page it asks them by, so that none is further than two presses
  // (OR-10864): three and Back, or two and More…. The others are left to the place's own pages where that is so of the
  // three alone; undefined, where it is of none. many: more are open than two pages could have.
  static near(gathered: readonly Choice[], onward: readonly Choice[], many: boolean): Choice[] | undefined {
    const on = gathered.filter(c => onward.includes(c));
    if (many || on.length < QuestionPages.acts) { return [...on, ...gathered.filter(c => !on.includes(c))]; }
    return on.length === QuestionPages.acts ? on : undefined;
  }
  static row(gathered: readonly Choice[]): Choice {
    return { id: this.id, label: 'More ways…', tone: 'way', command: `focus:ask:${this.id}`, note: OnwardRows.named(gathered) };
  }
  static opener(gathered: readonly Choice[]): Choice | undefined {
    return gathered.length ? { ...this.row(gathered), focus: 'Which way?', children: [...gathered] } : undefined;
  }
}
