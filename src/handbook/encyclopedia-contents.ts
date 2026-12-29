import type { Section } from './model';
import type { Chapter } from './encyclopedia';
import { EncyclopediaParts, type Part } from './encyclopedia-parts';
import { EncyclopediaBooks, type Book } from './encyclopedia-books';
import { HandbookHtml } from './render-html';
import { EncyclopediaWords } from './encyclopedia-words';
import { EncyclopediaMarks, type MarkSize } from './encyclopedia-marks';
import { DrawnEmblems } from '../presentation/drawn-emblems';
import { Emblems } from '../presentation/emblems';

// The encyclopedia's contents (doc/design/encyclopedia-architecture.md (archived: docs-prune-2026-12-28); the owner, 2
// December: "Most of the time major
// headings/groups aren't even in a TOC"): the book read top-down by the owner's ontology emblems, every part, every
// chapter in it, and every major heading and group of every chapter, each by its category's emblem; and a chapter's own
// contents, every section and all its groups. Each emblem is a mark in the paper's ink, never a control.
export class EncyclopediaContents {
  private readonly at = new Map<string, string>();
  constructor(readonly chapters: Chapter[]) {
    for (const c of chapters) { this.walk(c.id, c.sections); }
  }
  private walk(chapter: string, sections: Section[]) {
    for (const s of sections) {
      if (s.category && !this.at.has(s.category)) { this.at.set(s.category, `${chapter}.html#${EncyclopediaWords.section(s)}`); }
      this.walk(chapter, s.sections ?? []);
    }
  }
  // Where the group a category heads is (the beasts' order, the rings), for a kind line's cross-reference.
  group(category: string | undefined): string | undefined { return category ? this.at.get(category) : undefined; }
  // A drawn emblem, else a line glyph by its id (OR-8505: every entry its emblem from the one language).
  static mark(category: string | undefined, size: MarkSize = 'name', className = 'mark'): string {
    return DrawnEmblems.of(category) ? EncyclopediaMarks.html(category, size, className)
      : category && Emblems.has(category) ? Emblems.svg(category, `emblem ${className}`) : '';
  }
  private static esc(s: string): string { return HandbookHtml.esc(s); }
  private static head(c: Chapter, s: Section): string {
    return `<a href="${c.id}.html#${EncyclopediaWords.section(s)}">${this.mark(s.category)}${this.esc(s.title)}</a>`;
  }
  // A section in the book's index, its groups under it.
  private static headed(c: Chapter, s: Section): string {
    return `<li>${this.head(c, s)}${s.sections?.length ? `<ol>${s.sections.map(x => `<li>${this.head(c, x)}</li>`)
      .join('')}</ol>` : ''}</li>`;
  }
  // A book's index, on its own page under its subjects' cards (OR-8503: wandering kept, never the way in): its parts
  // by their emblems, their chapters, and their heads and groups.
  index(b: Book, count: (c: Chapter) => number): string {
    const parts = EncyclopediaBooks.parts(b).map(p => this.part(b, p, count)).filter(Boolean).join('');
    return parts ? `<section class="contents book" id="book-${b.id}" aria-labelledby="contents-head">`
      + `<h2 class="over" id="contents-head">The whole book</h2><div class="parts">${parts}</div></section>` : '';
  }
  private part(b: Book, p: Part, count: (c: Chapter) => number): string {
    const chapters = p.chapters.flatMap(id => this.chapters.filter(c => c.id === id));
    if (!chapters.length) { return ''; }
    // Each chapter's sections as they stand on its page, and their groups under them (OR-8552: the index mirrors the
    // pages, never a run of heads strung together).
    const items = chapters.map(c => {
      // A section under the chapter's own name stands for the chapter: its groups are the chapter's heads.
      const heads = c.sections.flatMap(s => s.title === c.title ? s.sections ?? [] : [s]);
      return `<li><a class="chapter" href="${c.id}.html" data-chapter="${c.id}">${EncyclopediaContents.esc(c.title)}`
        + `<span class="n">${count(c)}</span></a>${heads.length ? `<ol class="heads">${heads.map(s =>
          EncyclopediaContents.headed(c, s)).join('')}</ol>` : ''}</li>`;
    }).join('');
    return `<section class="part" id="${EncyclopediaBooks.anchor(b, p)}"><h3>${EncyclopediaContents.mark(p.emblem, 'head', 'mark part-mark')}`
      + `${EncyclopediaContents.esc(p.title)}</h3><ol class="chapters">${items}</ol></section>`;
  }
  // A chapter's own contents, as its page stands (OR-8552: "TOCs very impoverished and don't reflect the structure of
  // the page"): every section and group at every depth, each by its emblem, and every entry under it by its name, a
  // long run of them folded under its count (open where there are a dozen or fewer). A section whose only children are
  // its entries is that fold itself, its name the fold's head and its count beside it (the owner, 15 December: "`Level
  // 1 > 19 entries v` could logically be one folder instead of two entries", OR-8606).
  toc(c: Chapter): string {
    return `<ol>${c.sections.map(s => EncyclopediaContents.li(s)).join('')}</ol>`;
  }
  static li(s: Section): string {
    const members = [...(s.entries ?? []).map(e => [e.id, e.title] as const),
      ...(s.table?.ids ?? []).map((id, i) => [id, s.table!.rows[i]![0] ?? id] as const)];
    const listed = members.map(([id, t]) => `<li class="member"><a href="${EncyclopediaWords.leaf(id)}">${
      this.esc(t)}</a></li>`).join('');
    const folded = members.length ? `<details${members.length <= 12 ? ' open' : ''}><summary>${members.length} ${
      members.length === 1 ? 'entry' : 'entries'}</summary><ol class="members">${listed}</ol></details>` : '';
    const inner = (s.sections ?? []).map(x => this.li(x)).join('');
    const head = `<a href="#${EncyclopediaWords.section(s)}">${this.mark(s.category)}${this.esc(s.title)}</a>`;
    if (members.length && !inner) {
      return `<li><details${members.length <= 12 ? ' open' : ''}><summary>${head}<span class="n">${members.length}</span>`
        + `</summary><ol class="members">${listed}</ol></details></li>`;
    }
    return `<li>${head}${folded}${inner ? `<ol>${inner}</ol>` : ''}</li>`;
  }
  // A chapter's head over its name: its book, and its part's emblem and word, back to that part in its book's page.
  static over(c: Chapter): string {
    const p = EncyclopediaParts.part(c.id), b = EncyclopediaBooks.book(c.id);
    return p && b ? `<p class="over part-of"><a href="${b.id}.html">${this.esc(b.title)}</a>`
      + `<span class="sep" aria-hidden="true"> · </span><a href="${b.id}.html#${EncyclopediaBooks.anchor(b, p)}">${
        this.mark(p.emblem)}${this.esc(p.title)}</a></p>` : '';
  }
  // On a narrow page a chapter's contents are shut as they are met, before they are laid out: shut at the page's end,
  // they had been drawn whole first, and drawn again without them (OR-12419).
  static readonly shut = '<script>if (matchMedia("(max-width: 1024px)").matches) '
    + '{ document.currentScript.parentElement.open = false; }</script>';
  static readonly css = `
/* The emblems: ink on nothing at the text's size (OR-7171), in the paper's ink as the build writes them. */
${EncyclopediaMarks.css}:is(img, i).mark { display: inline-block; width: 1.45em; height: 1.45em; margin: 0 .35em 0 0; vertical-align: -.38em; }
.part-of a { color: var(--dim); }
.part-of :is(img, i).mark { width: 26px; height: 26px; }
h2 :is(img, i).mark, h3 :is(img, i).mark { width: 1.6em; height: 1.6em; vertical-align: -.45em; }
.entry .kind :is(img, i).mark { width: 22px; height: 22px; vertical-align: -7px; margin-right: 6px; }
.entry .kind a { color: inherit; } .entry .kind a:hover { text-decoration: underline 1px var(--hair); }
td :is(img, i).mark { width: 22px; height: 22px; vertical-align: -6px; }
.toc :is(img, i).mark { width: 20px; height: 20px; vertical-align: -5px; margin-right: 6px; }
.contents { margin: 34px 0 0; } .contents > .over { margin: 0 0 6px; padding: 0; border: 0; }
.book { margin: 0 0 40px; } .book > h2 { margin: 0; font: 400 30px/1.2 var(--told); }
.book > .lede { margin: 4px 0 12px; font: 400 15px/1.5 var(--do); color: var(--dim); }
.part-of .sep { color: var(--dim); }
.parts { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 6px 44px;
  border-top: 1px solid var(--rule); }
.part { padding: 16px 0 14px; border-bottom: 1px solid var(--hair); }
.part h3 { display: flex; align-items: center; gap: 12px; margin: 0 0 14px; font: 600 15px/1.2 var(--do);
  letter-spacing: .16em; text-transform: uppercase; }
.part .part-mark { width: 64px; height: 64px; margin: 0; vertical-align: middle; }
.chapters { list-style: none; padding: 0; margin: 0; } .chapters > li { margin: 0 0 10px; }
.chapters .chapter { display: flex; align-items: baseline; gap: 10px; font: 400 21px/1.25 var(--told); }
.chapters .chapter:hover { text-decoration: underline 1px var(--ink); text-underline-offset: 3px; }
.chapters .n { font: 500 11px/1 var(--do); letter-spacing: .18em; color: var(--dim); }
.toc summary .n { margin-left: 1ch; font: 500 11px/1 var(--do); letter-spacing: .18em; color: var(--dim); }
.heads { list-style: none; margin: 6px 0 0; padding: 0; font: 400 14.5px/1.9 var(--do); color: var(--dim); }
.heads ol { list-style: none; margin: 0 0 2px; padding-left: 18px; }
.toc details { margin: 0 0 4px 4px; } .toc summary { cursor: pointer; color: var(--dim); font-size: 13px; }
#chapter-contents { margin-left: 0; } #chapter-contents > summary { font-size: 16px; margin-bottom: 8px; }
.toc .members { padding-left: 12px; } .toc .member a { color: var(--dim); }
.heads a { color: var(--dim); overflow-wrap: anywhere; }
.heads .sep { vertical-align: middle; } .heads a:hover { color: var(--ink); }
.heads :is(img, i).mark { width: 22px; height: 22px; vertical-align: -6px; }
`;
}
