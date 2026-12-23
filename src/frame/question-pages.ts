import type { Choice } from '../presentation/choice-list';

// A heading on the page after the four: its words, and the row it stands before.
export interface Group { label: string; at: number }
// A page of the question: its rows, the pages see more and Back turn to (none where there is none), and see more's
// words.
export interface Page { rows: Choice[]; label: string; groups?: Group[] }

// A question's rows cut into its pages (doc/design/menu-items.md rules 2 and 3): three acts a page after the first, its
// fourth place the way back's. The place's question lays its rest out by these (PlaceQuestion).
export class QuestionPages {
  // The acts a page after the first holds, Back the fourth.
  static readonly acts = 3;
  static chunk<T>(xs: T[], per: number): T[][] {
    return Array.from({ length: Math.ceil(xs.length / per) }, (_, i) => xs.slice(i * per, (i + 1) * per));
  }
  // A kind's rows a page at a time under its heading, the first page named by it.
  static of(rows: Choice[], label: string): Page[] { return this.headed(this.chunk(rows, this.acts), label); }
  // The same where the turn to the next page is a counted row, More… and Back the third and fourth of a page that
  // another follows: two acts on each, three on the last.
  static counted(rows: Choice[], label: string): Page[] {
    const before = Math.max(0, Math.ceil((rows.length - this.acts) / (this.acts - 1))) * (this.acts - 1);
    return this.headed([...this.chunk(rows.slice(0, before), this.acts - 1),
      ...before < rows.length ? [rows.slice(before)] : []], label);
  }
  private static headed(cut: Choice[][], label: string): Page[] {
    // A kind's page as the control that turns to it names it: "People ›".
    return cut.map((r, i) => ({ rows: r, label: i ? '' : label.replace(/ (from here|here)$/, ''),
      groups: [{ label, at: 0 }] }));
  }
  // A kind that begins where the last page has room, and goes on over pages of its own.
  static onward(pages: Page[], late: Choice[], label: string): Page[] {
    const last = pages.at(-1)!, room = pages.length > 1 ? Math.max(0, this.acts - last.rows.length) : 0;
    return !room || !late.length ? [...pages, ...this.of(late, label)]
      : [...pages.slice(0, -1), this.under(last, late.slice(0, room), label), ...this.of(late.slice(room), label)];
  }
  private static under(p: Page, late: Choice[], label: string): Page {
    const groups = p.groups ?? [];
    return { ...p, rows: [...p.rows, ...late],
      groups: groups.at(-1)?.label === label ? groups : [...groups, { label, at: p.rows.length }] };
  }
}
