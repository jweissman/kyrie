import { Wikilinks } from 'kyr-lang';
import type { Section } from './model';
import type { Chapter } from './encyclopedia';
import { EncyclopediaBooks, type Book } from './encyclopedia-books';
import { EncyclopediaPlates } from './encyclopedia-plates';
import { EncyclopediaParts } from './encyclopedia-parts';
import { HandbookHtml } from './render-html';
import { EncyclopediaMarks } from './encyclopedia-marks';
import { Emblems } from '../presentation/emblems';
import { FigureMark } from '../presentation/figure-mark';
import { Identity } from '../presentation/identity';

// The book apart as the owner would enter it (the owner, 13 December: "when you enter, we ask which book are you after
// … then bring you in, where you can navigate the various subjects as card selection"; OR-8503): its opening page asks
// which book, the three by their cards (the referee's guide shown once a life has gone past its first few scenes, read
// from the mark the game keeps in this browser: EncyclopediaBooks.seasoned); each book's page its subjects as cards,
// most urgent first, and under them, for whoever would wander, the book's whole index. The search over every entry
// stays on the opening page, after the question, never the way in.
export class EncyclopediaShelf {
  static readonly title = Identity.books;
  constructor(private readonly chapters: Chapter[], private readonly count: (ss: Section[]) => number) {}
  private static esc(s: string): string { return HandbookHtml.esc(s); }
  // The book's name, its glyph before it: the front door's masthead, its line under it; each book's running head.
  private static imprint(linked: boolean): string {
    const name = `${Emblems.svg('the_book')}${this.title}`;
    return linked ? `<p class="over imprint"><a href="index.html">${name}</a></p>`
      : `<p class="over imprint masthead">${name}</p><p class="masthead-line">${this.esc(Identity.booksLine)}</p>`;
  }
  // The question, the books, and the search.
  question(): string {
    const books = EncyclopediaBooks.books.map(b => this.bookCard(b)).join('');
    return EncyclopediaShelf.imprint(false) + '<h1>Which book are you after?</h1>'
      + `<nav class="four books-three" aria-label="The books">${books}</nav>`
      + `<p class="kept-said" hidden>${EncyclopediaShelf.esc(EncyclopediaBooks.keptSaid)}</p>`
      + `<script>${EncyclopediaShelf.gate}</script>`;
  }
  // A book's card: its emblem, its title, what it is for, and its subjects named.
  private static frontispiece(b: Book): string {
    const chapters: Record<string, string> = { players: 'arms', bestiary: 'creatures', referee: 'wonders' };
    const chapter = chapters[b.id];
    const plate = chapter && EncyclopediaPlates.opening(chapter);
    return plate ? `<img class="frontispiece" src="../${this.esc(plate.src)}" alt="" width="${plate.width}" height="${plate.height}">` : '';
  }
  private bookCard(b: Book): string {
    const subjects = b.chapters.flatMap(id => this.chapters.filter(c => c.id === id)).map(c => c.title);
    return `<a class="card big" href="${b.id}.html" data-book="${b.id}"${b.id === EncyclopediaBooks.kept
      ? ' data-kept hidden' : ''}>${EncyclopediaShelf.frontispiece(b)}${EncyclopediaShelf.card(b.title, b.lede, b.emblem, subjects.join(' · '))}</a>`;
  }
  // A book's own page: its subjects as cards, most urgent first, then its index.
  book(b: Book, contents: string): string {
    const cards = b.chapters.flatMap(id => this.chapters.filter(c => c.id === id)).map(c => this.subjectCard(c));
    return EncyclopediaShelf.imprint(true) + `<header class="volume-title">${EncyclopediaShelf.frontispiece(b)}<div><h1>${EncyclopediaShelf.esc(b.title)}`
      + `</h1><p class="lede">${EncyclopediaShelf.esc(b.lede)}</p><nav class="volume-links" aria-label="Find an entry"><a class="index-link" href="#contents-head">Contents</a><a class="index-link" href="#alphabetical-index">A–Z index</a></nav></div></header><nav class="four subjects" aria-label="Subjects">${
        cards.join('')}</nav>${contents}`;
  }
  private subjectCard(c: Chapter): string {
    const part = EncyclopediaParts.part(c.id), line = EncyclopediaBooks.subject(c.id)?.line ?? Wikilinks.plain(c.lede[0] ?? '');
    return `<a class="card big" href="${c.id}.html" data-chapter="${c.id}">${
      EncyclopediaShelf.card(c.title, line, part?.emblem, `${this.count(c.sections)} entries`)}${
      c.id === 'callings' ? EncyclopediaShelf.figures(c) : ''}</a>`;
  }
  private static card(title: string, line: string, emblem: string | undefined, note: string): string {
    return `${EncyclopediaMarks.html(emblem, 'head', 'card-emblem')}<h2>${this.esc(title)}</h2>`
      + `<p>${this.esc(line)}</p><span class="n">${this.esc(note)}</span>`;
  }
  private static figures(c: Chapter): string {
    const entries = c.sections.flatMap(s => s.entries ?? []).filter(e => e.figure);
    return `<span class="figures" aria-hidden="true">${entries.map(e => FigureMark.svg(e.figure!,
      { size: 'icon', root: '../', apart: 'card' })).join('')}</span>`;
  }
  // The referee's guide shown where this browser has kept a life past its first few scenes (the mark the game sets:
  // EncyclopediaBooks.seasoned, in its channel as every name the page keeps is), else the line saying when it opens.
  static readonly gate = `(() => { let seen = false;
  try { seen = !!localStorage.getItem('${EncyclopediaBooks.seasoned}' + (/\\/next\\//.test(location.pathname) ? '.next' : '')); } catch (e) {}
  document.querySelectorAll('[data-kept]').forEach(el => { el.hidden = !seen; });
  document.querySelectorAll('.kept-said').forEach(el => { el.hidden = seen; }); })();`;
  static readonly css = `
.imprint, .imprint a { display: flex; align-items: center; gap: .55em; }
.imprint .emblem { width: 22px; height: 22px; }
.over a { color: inherit; }
.kept-said { margin: 4px 0 0; font: 400 16px/1.5 var(--told); color: var(--dim); }
.four { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15em), 1fr));
  gap: clamp(10px, 2vw, 24px); margin: 24px 0 12px; }
.subjects { margin-bottom: 40px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 15em), 1fr)); }
.card.big { display: grid; grid-template: auto 1fr auto / auto minmax(0, 1fr); align-items: start;
  column-gap: clamp(10px, 1.6vw, 20px); row-gap: 4px; padding: clamp(14px, 2vw, 24px) 0;
  border-top: 1px solid var(--rule); border-bottom: 1px solid var(--hair); }
.books-three { gap: clamp(16px, 3vw, 36px); }
.books-three .card { grid-template-columns: clamp(52px, 6vw, 84px) minmax(0, 1fr);
  border-top: 3px double var(--rule); border-bottom: 0; padding-block: clamp(14px, 1.8vw, 24px); }
.books-three .card .card-emblem { width: 100%; }
.books-three .card h2 { font-variant-caps: small-caps; letter-spacing: .025em; }
.books-three .card .n { line-height: 1.5; }
.card.big[hidden] { display: none; }
.card.big .card-emblem { width: clamp(40px, 4vw, 56px); aspect-ratio: 1; grid-row: 1 / -1; }
.card h2 { grid-column: 2; font: 400 clamp(22px, 2.2vw, 29px)/1.16 var(--told);
  margin: 0; color: var(--ink); border: 0; padding: 0; text-wrap: balance; }
.card p { grid-column: 2; margin: 0 0 4px; color: var(--ink); font-size: 16px; line-height: 1.45; }
.card .n { grid-column: 2; font: 400 14px/1.35 var(--do); color: var(--dim); }
.card .figures { grid-column: 2; display: flex; flex-wrap: wrap; gap: 4px; margin-block: 4px 0; }
.folio .card:hover { text-decoration: none; }
.card:is(:hover, :focus-visible) h2 { text-decoration: underline 1px var(--ink); text-underline-offset: 4px; }
.books-three .card.big { grid-template: auto auto 1fr auto / 34px minmax(0, 1fr); border-block: 0;
  align-content: start; gap: 6px 10px; padding: 0 0 16px; }
.frontispiece { display: block; width: 100%; height: auto; object-fit: contain; }
.books-three .card .frontispiece { grid-column: 1 / -1; margin-bottom: 7px; }
.books-three .card.big .card-emblem { width: 34px; grid-row: 2; align-self: center; }
.books-three .card.big h2 { align-self: center; }
.books-three .card.big :is(p, .n) { grid-column: 1 / -1; }
@media (min-width: 641px) {
  .books-three .card.big { grid-template-rows: auto auto 1fr auto; border-top: 3px double var(--rule); padding-top: 10px; }
  .books-three .card.big .card-emblem, .books-three .card.big h2 { grid-row: 1; }
  .books-three .card .frontispiece { grid-row: 2; max-height: 28vh; margin-block: 4px; }
}
.volume-title { display: grid; grid-template-columns: minmax(135px, 1fr) 2fr; align-items: center;
  gap: clamp(14px, 4vw, 54px); padding-block: 12px 18px; border-bottom: 3px double var(--rule); }
.volume-title h1 { margin: 0; } .volume-title .lede { margin-block: 8px; }
.index-link { text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 640px) {
  .books-three { grid-template-columns: 1fr; gap: 16px; }
  .books-three .card.big { grid-template: auto auto auto / 32% 24px 1fr; border-bottom: 1px solid var(--rule); }
  .books-three .card.big .frontispiece { grid-area: 1 / 1 / 4 / 2; align-self: start; margin: 0; }
  .books-three .card.big .card-emblem { grid-area: 1 / 2; width: 24px; }
  .books-three .card.big h2 { grid-area: 1 / 3; font-size: 22px; }
  .books-three .card.big :is(p, .n) { grid-column: 2 / -1; }
  .volume-title { grid-template-columns: 30% minmax(0, 1fr); }
  .volume-title h1 { font-size: 30px; } .volume-title .lede { font-size: 16px; }
}
`;
}
