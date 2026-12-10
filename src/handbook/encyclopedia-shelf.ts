import type { Section } from './model';
import type { Chapter } from './encyclopedia';
import { EncyclopediaBooks, type Book } from './encyclopedia-books';
import { EncyclopediaParts } from './encyclopedia-parts';
import { HandbookHtml } from './render-html';
import { DrawnEmblems } from '../presentation/drawn-emblems';
import { FigureMark } from '../presentation/figure-mark';

// The book apart as the owner would enter it (the owner, 13 December: "when you enter, we ask which book are you after
// … then bring you in, where you can navigate the various subjects as card selection"; OR-8503): its opening page asks
// which book, the three by their cards (the referee's guide shown once a life has gone past its first few scenes, read
// from the mark the game keeps in this browser: EncyclopediaBooks.seasoned); each book's page its subjects as cards,
// most urgent first, and under them, for whoever would wander, the book's whole index. The search over every entry
// stays on the opening page, after the question, never the way in.
export class EncyclopediaShelf {
  constructor(private readonly chapters: Chapter[], private readonly count: (ss: Section[]) => number) {}
  private static esc(s: string): string { return HandbookHtml.esc(s); }
  // The question, the books, and the search.
  question(): string {
    const books = EncyclopediaBooks.books.map(b => this.bookCard(b)).join('');
    return '<p class="over">A reference for travellers</p><h1 class="asks">Which book are you after?</h1>'
      + `<nav class="four books-three" aria-label="The books">${books}</nav>`
      + `<p class="kept-said" hidden>${EncyclopediaShelf.esc(EncyclopediaBooks.keptSaid)}</p>`
      + `<script>${EncyclopediaShelf.gate}</script>`;
  }
  // A book's card: its emblem, its title, what it is for, and its subjects named.
  private bookCard(b: Book): string {
    const subjects = b.chapters.flatMap(id => this.chapters.filter(c => c.id === id)).map(c => c.title);
    return `<a class="card big" href="${b.id}.html" data-book="${b.id}"${b.id === EncyclopediaBooks.kept
      ? ' data-kept hidden' : ''}>${DrawnEmblems.html(b.emblem, '../', 'card-emblem')}<h2>${
      EncyclopediaShelf.esc(b.title)}</h2><p>${EncyclopediaShelf.esc(b.lede)}</p><span class="n">${
      EncyclopediaShelf.esc(subjects.join(' · '))}</span></a>`;
  }
  // A book's own page: its subjects as cards, most urgent first, then its index.
  book(b: Book, contents: string): string {
    const cards = b.chapters.flatMap(id => this.chapters.filter(c => c.id === id)).map(c => this.subjectCard(c));
    return `<p class="over"><a href="index.html">The Encyclopedia of Imbar</a></p><h1>${EncyclopediaShelf.esc(b.title)}`
      + `</h1><p class="lede">${EncyclopediaShelf.esc(b.lede)}</p><nav class="four subjects" aria-label="Subjects">${
        cards.join('')}</nav>${contents}`;
  }
  // A subject's card: its part's emblem, its title, what it is for, its figures (the callings'), how many entries.
  private subjectCard(c: Chapter): string {
    const part = EncyclopediaParts.part(c.id), line = EncyclopediaBooks.subject(c.id)?.line ?? c.lede[0] ?? '';
    return `<a class="card big" href="${c.id}.html" data-chapter="${c.id}">${DrawnEmblems.html(part?.emblem, '../',
      'card-emblem')}<h2>${EncyclopediaShelf.esc(c.title)}</h2>${c.id === 'callings' ? EncyclopediaShelf.figures(c) : ''}`
      + `<p>${EncyclopediaShelf.esc(line)}</p><span class="n">${this.count(c.sections)} entries</span></a>`;
  }
  // The callings' figures in a row, each the design system's at its icon size, in the paper's ink.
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
.asks { margin-bottom: 8px; }
.kept-said { margin: 4px 0 0; font: italic 400 16px/1.5 var(--told); color: var(--dim); }
.card.big[hidden] { display: none; }
.books-three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.books-three .n { letter-spacing: .08em; text-transform: none; font: 400 14px/1.45 var(--do); }
.subjects { margin-bottom: 40px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); }
.over a { color: inherit; }
@media (max-width: 1024px) { .books-three { grid-template-columns: minmax(0, 1fr); } }
`;
}
