import type { Choice } from '../presentation/choice-list';
import { Words } from '../presentation/words';

// A heading on the page after the four: its words, and the row it stands before.
export interface Group { label: string; at: number }
// A page of the question: its rows, the pages see more and Back turn to (none where there is none), and see more's
// words.
export interface Page { rows: Choice[]; label: string; groups?: Group[] }
// The pages of a question, and how many of them each counted row of the first turns to, in order after it.
export interface Paged { pages: Page[]; counted: number[] }

// A question's pages as they are turned: see QuestionPages.run.
interface Run { counted: readonly number[]; chain: number; of: number; turned?: boolean }

// A question's rows cut into its pages (doc/design/menu-items.md rules 2 and 3): four acts a page after the first, the
// way back no row of it (WayOut). The place's question lays its rest out by these (PlaceQuestion).
export class QuestionPages {
  // The acts a page after the first holds.
  static readonly acts = 4;
  static chunk<T>(xs: T[], per: number): T[][] {
    return Array.from({ length: Math.ceil(xs.length / per) }, (_, i) => xs.slice(i * per, (i + 1) * per));
  }
  // A kind's rows a page at a time under its heading, the first page named by it.
  static of(rows: Choice[], label: string): Page[] { return this.headed(this.chunk(rows, this.acts), label); }
  // The same where the turn to the next page is a counted row, More… the fourth of a page that another follows: three
  // acts on each, four on the last.
  static counted(rows: Choice[], label: string): Page[] {
    const before = Math.max(0, Math.ceil((rows.length - this.acts) / (this.acts - 1))) * (this.acts - 1);
    return this.headed([...this.chunk(rows.slice(0, before), this.acts - 1),
      ...before < rows.length ? [rows.slice(before)] : []], label);
  }
  // Every kind that the pages a turn goes to hold, in their order ("People and things"), said in its note. Called by
  // the first of them alone, "People ›" had had a find among the things looked for by nobody (OR-11202); called by
  // them all, one turn had six names in a day, "Ways and time ›", "People, things, ways and time ›" (OR-12258).
  static ahead(pages: readonly Page[]): string {
    const kinds = [...new Set(pages.flatMap(p => (p.groups ?? []).map(g => this.short(g.label))))];
    return kinds.length ? Words.upper(Words.listed(kinds.map(k => k.toLowerCase()))) : pages[0]?.label ?? '';
  }
  // A kind as the control that turns to it names it: "People".
  private static short(label: string): string { return label.replace(/ (from here|here)$/, ''); }
  private static headed(cut: Choice[][], label: string): Page[] {
    return cut.map((r, i) => ({ rows: r, label: i ? '' : this.short(label),
      groups: [{ label, at: 0 }] }));
  }
  // The run of pages one of them is of, turned through by itself: from its first, whose Back is the first page of all,
  // to its last. counted: how many pages each counted row of the first page turns to, in order after it; then the rest,
  // which the first page itself turns on to, up to chain; then the company's own. own: whether the turn on is a row.
  // turned: whether a press of the first page turns to the rest, which turns on by a row then.
  static run(n: number, { counted, chain, of, turned = false }: Run): { from: number; last: number; own: boolean } {
    let from = 1;
    for (const c of counted) {
      if (n >= from && n < from + c) { return { from, last: from + c - 1, own: true }; }
      from += c;
    }
    return n < chain ? { from, last: chain - 1, own: turned && n > 0 } : { from: chain, last: of - 1, own: true };
  }
  // Each counted row of the first page, by its id, with the pages it turns to.
  static turnings(pages: Page[], at: { counted: readonly number[]; chain: number }): [string, Page[]][] {
    return pages[0]!.rows.flatMap((r): [string, Page[]][] => {
      const to = Number(/^focus:page:(\d+)$/.exec(r.command ?? '')?.[1] ?? 0);
      return to ? [[r.id, pages.slice(to, this.run(to, { ...at, of: pages.length }).last + 1)]] : [];
    });
  }
  // Pages cut again so, each heading kept before the row it stood before, and over the next page where its kind goes
  // on.
  static recounted(pages: Page[]): Page[] {
    const rows = pages.flatMap(p => p.rows), heads: Group[] = [];
    let from = 0;
    for (const p of pages) {
      // Rows of no kind end the heading before them.
      for (const g of p.groups ?? [{ label: '', at: 0 }]) {
        if (heads.at(-1)?.label !== g.label) { heads.push({ label: g.label, at: from + g.at }); }
      }
      from += p.rows.length;
    }
    let at = 0;
    return this.counted(rows, '').map(({ rows: cut }) => {
      const from = at, first = heads.findLast(h => h.at <= from);
      at += cut.length;
      const groups = [...first ? [{ label: first.label, at: 0 }] : [], ...heads.filter(h => h.at > from && h.at < at)
        .map(h => ({ label: h.label, at: h.at - from }))].filter(g => g.label);
      return { rows: cut, label: '', ...groups.length ? { groups } : {} };
    });
  }
  // Whether a kind that goes on after these begins a page of its own: the first page takes none on.
  static full(pages: readonly Page[]): boolean { return !this.room(pages); }
  private static room(pages: readonly Page[]): number {
    return pages.length > 1 ? Math.max(0, this.acts - pages.at(-1)!.rows.length) : 0;
  }
  // A kind that begins where the last page has room, and goes on over pages of its own.
  static onward(pages: Page[], late: Choice[], label: string): Page[] {
    const last = pages.at(-1)!, room = this.room(pages);
    return !room || !late.length ? [...pages, ...this.of(late, label)]
      : [...pages.slice(0, -1), this.under(last, late.slice(0, room), label), ...this.of(late.slice(room), label)];
  }
  private static under(p: Page, late: Choice[], label: string): Page {
    const groups = p.groups ?? [];
    return { ...p, rows: [...p.rows, ...late],
      groups: groups.at(-1)?.label === label ? groups : [...groups, { label, at: p.rows.length }] };
  }
}
