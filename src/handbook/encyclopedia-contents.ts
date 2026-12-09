import type { Section } from './model';
import type { Chapter } from './encyclopedia';
import { EncyclopediaParts, type Part } from './encyclopedia-parts';
import { EncyclopediaBooks, type Book } from './encyclopedia-books';
import { HandbookHtml } from './render-html';
import { DrawnEmblems } from '../presentation/drawn-emblems';

// The encyclopedia's contents (doc/design/encyclopedia-architecture.md; the owner, 2 December: "Most of the time major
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
      if (s.category && !this.at.has(s.category)) { this.at.set(s.category, `${chapter}.html#${HandbookHtml.anchor(s.id)}`); }
      this.walk(chapter, s.sections ?? []);
    }
  }
  // Where the group a category heads is (the beasts' order, the rings), for a kind line's cross-reference.
  group(category: string | undefined): string | undefined { return category ? this.at.get(category) : undefined; }
  static mark(category: string | undefined, size = 'mark'): string {
    return DrawnEmblems.html(category, '../', size);
  }
  private static esc(s: string): string { return HandbookHtml.esc(s); }
  // A chapter's heads: its sections, or where one section is the whole chapter under its own name, that one's groups.
  static heads(c: Chapter): Section[] {
    const only = c.sections.length === 1 ? c.sections[0]! : undefined;
    return only && only.sections?.length && only.title === c.title ? [only, ...only.sections] : c.sections;
  }
  private static head(c: Chapter, s: Section): string {
    return `<a href="${c.id}.html#${HandbookHtml.anchor(s.id)}">${this.mark(s.category)}${this.esc(s.title)}</a>`;
  }
  // The whole encyclopedia's contents, on its opening page: its three books (OR-7716, OR-7788), in each its parts by
  // their emblems, their chapters, and their heads and groups.
  landing(count: (c: Chapter) => number): string {
    const books = EncyclopediaBooks.books.map(b => this.book(b, count)).filter(Boolean).join('');
    return `<section class="contents" aria-labelledby="contents-head"><h2 class="over" id="contents-head">Contents</h2>`
      + `<div class="books">${books}</div></section>`;
  }
  private book(b: Book, count: (c: Chapter) => number): string {
    const parts = EncyclopediaBooks.parts(b).map(p => this.part(b, p, count)).filter(Boolean).join('');
    return parts ? `<section class="book" id="book-${b.id}"><h2>${EncyclopediaContents.esc(b.title)}</h2>`
      + `<p class="lede">${EncyclopediaContents.esc(b.lede)}</p><div class="parts">${parts}</div></section>` : '';
  }
  private part(b: Book, p: Part, count: (c: Chapter) => number): string {
    const chapters = p.chapters.flatMap(id => this.chapters.filter(c => c.id === id));
    if (!chapters.length) { return ''; }
    const items = chapters.map(c => {
      const heads = EncyclopediaContents.heads(c).flatMap(s => [s, ...s.sections ?? []])
        .filter((s, i, all) => all.findIndex(x => x.id === s.id) === i && s.title !== c.title);
      return `<li><a class="chapter" href="${c.id}.html" data-chapter="${c.id}">${EncyclopediaContents.esc(c.title)}`
        + `<span class="n">${count(c)}</span></a>${heads.length ? `<p class="heads">${heads.map(s =>
          EncyclopediaContents.head(c, s)).join('<span class="sep" aria-hidden="true"> · </span>')}</p>` : ''}</li>`;
    }).join('');
    return `<section class="part" id="${EncyclopediaBooks.anchor(b, p)}"><h3>${EncyclopediaContents.mark(p.emblem, 'mark part-mark')}`
      + `${EncyclopediaContents.esc(p.title)}</h3><ol class="chapters">${items}</ol></section>`;
  }
  // A chapter's own contents: every section, and every group under it, each by its emblem (no group dropped for being
  // many).
  toc(c: Chapter): string {
    return `<ol>${c.sections.map(s => EncyclopediaContents.li(s, true)).join('')}</ol>`;
  }
  private static li(s: Section, deep: boolean): string {
    return `<li><a href="#${HandbookHtml.anchor(s.id)}">${this.mark(s.category)}${this.esc(s.title)}</a>${
      deep && s.sections?.length ? `<ol>${s.sections.map(x => this.li(x, false)).join('')}</ol>` : ''}</li>`;
  }
  // A chapter's head over its name: its book, and its part's emblem and word, back to that part in its book.
  static over(c: Chapter): string {
    const p = EncyclopediaParts.part(c.id), b = EncyclopediaBooks.book(c.id);
    return p && b ? `<p class="over part-of"><a href="index.html#book-${b.id}">${this.esc(b.title)}</a>`
      + `<span class="sep" aria-hidden="true"> · </span><a href="index.html#${EncyclopediaBooks.anchor(b, p)}">${
        this.mark(p.emblem, 'mark')}${this.esc(p.title)}</a></p>` : '';
  }
  static readonly css = `
/* The emblems: ink on nothing at the text's size (OR-7171), multiplied into the paper so that they are its ink. */
img.mark, .card-emblem { filter: url(#emblem-ink); }
img.mark { display: inline-block; width: 1.45em; height: 1.45em; margin: 0 .35em 0 0; vertical-align: -.38em; }
.part-of a { display: inline-flex; align-items: center; gap: 2px; color: var(--dim); }
.part-of img.mark { width: 26px; height: 26px; }
h2 img.mark, h3 img.mark { width: 1.6em; height: 1.6em; vertical-align: -.45em; }
.entry .kind img.mark { width: 22px; height: 22px; vertical-align: -7px; margin-right: 6px; }
.entry .kind a { color: inherit; } .entry .kind a:hover { text-decoration: underline 1px var(--hair); }
td img.mark { width: 22px; height: 22px; vertical-align: -6px; }
.toc img.mark { width: 20px; height: 20px; vertical-align: -5px; margin-right: 6px; }
.contents { margin: 34px 0 0; } .contents > .over { margin: 0 0 6px; padding: 0; border: 0; color: var(--ink); }
.book { margin: 0 0 40px; } .book > h2 { margin: 0; font: 400 30px/1.2 var(--told); }
.book > .lede { margin: 4px 0 12px; font: 400 15px/1.5 var(--do); color: var(--dim); }
.part-of .sep { color: var(--dim); }
.parts { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 6px 44px;
  border-top: 1px solid var(--rule); }
.part { padding: 16px 0 14px; border-bottom: 1px solid var(--hair); }
.part h3 { display: flex; align-items: center; gap: 12px; margin: 0 0 8px; font: 600 15px/1.2 var(--do);
  letter-spacing: .16em; text-transform: uppercase; }
.part img.part-mark { width: 64px; height: 64px; margin: 0; vertical-align: middle; }
.part h3 { margin-bottom: 14px; }
.chapters { list-style: none; padding: 0; margin: 0; } .chapters > li { margin: 0 0 10px; }
.chapters .chapter { display: flex; align-items: baseline; gap: 10px; font: 400 21px/1.25 var(--told); }
.chapters .chapter:hover { text-decoration: underline 1px var(--ink); text-underline-offset: 3px; }
.chapters .n { font: 500 11px/1 var(--do); letter-spacing: .18em; color: var(--dim); }
.heads { margin: 6px 0 0; font: 400 14.5px/2 var(--do); color: var(--dim); }
.heads a { display: inline-flex; align-items: center; gap: 5px; color: var(--dim); white-space: nowrap; vertical-align: middle; }
.heads .sep { vertical-align: middle; } .heads a:hover { color: var(--ink); }
.heads img.mark { width: 22px; height: 22px; vertical-align: 0; margin: 0; flex: none; }
.card.big .card-emblem { width: 88px; height: 88px; margin: -4px 0 10px -6px; }
@media (max-width: 640px) { .parts { grid-template-columns: 1fr; }
  .card.big { flex-direction: row; flex-wrap: wrap; align-items: center; column-gap: 12px; }
  .card.big .card-emblem { width: 56px; height: 56px; margin: 0; } .card.big :is(.n, .figures) { flex-basis: 100%; } }
`;
}
