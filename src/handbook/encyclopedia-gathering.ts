import type { Encyclopedia } from './encyclopedia';
import type { Book } from './encyclopedia-books';
import type { BookChapter, BookData } from '../presentation/books';
import { BookGathering, type Gathered } from '../presentation/book-gathering';
import { EncyclopediaData } from './encyclopedia-data';
import { HandbookHtml } from './render-html';

// The entrances of the book apart, each gathering what it holds and inviting a reader in (OR-9723; BookGathering): a
// chapter's head its counts, its largest groups and where its kinds are met, and a frieze of a few of its plates, each
// to its entry; a book's page, under its subjects' cards, a frieze of plates from across its subjects.
export class EncyclopediaGathering {
  private readonly data: BookData;
  constructor(book: Encyclopedia) { this.data = new EncyclopediaData(book).data(); }
  private static esc(s: string): string { return HandbookHtml.esc(s); }
  private chapterOf(id: string): BookChapter | undefined { return this.data.chapters.find(c => c.id === id); }
  // A chapter's gathering, under its lede.
  chapter(id: string): string {
    const c = this.chapterOf(id), g = c && BookGathering.of(c);
    if (!g?.facts.length) { return ''; }
    return `<section class="gathering" aria-label="What it holds"><dl>${g.facts.map(([k, v]) =>
      `<dt class="label">${EncyclopediaGathering.esc(k)}</dt><dd>${EncyclopediaGathering.esc(v)}</dd>`).join('')}</dl>${
      EncyclopediaGathering.frieze(id, g.plates)}</section>`;
  }
  // A book's frieze: from each of its subjects, its plates, one subject after another, as many as a frieze holds.
  book(b: Book): string {
    const each = b.chapters.flatMap(id => {
      const c = this.chapterOf(id);
      return c ? [BookGathering.of(c).plates.map(p => [id, p] as const)] : [];
    });
    const plates = Array.from({ length: BookGathering.plates }, (_, i) => each.flatMap(x => x[i] ? [x[i]] : [])).flat()
      .slice(0, BookGathering.plates * 2);
    return plates.length ? `<section class="gathering book-frieze" aria-label="From its pages">${plates.map(([id, p]) =>
      EncyclopediaGathering.plate(id, p)).join('')}</section>` : '';
  }
  private static frieze(chapter: string, plates: Gathered['plates']): string {
    return plates.length ? `<div class="frieze">${plates.map(p => this.plate(chapter, p)).join('')}</div>` : '';
  }
  private static plate(chapter: string, p: Gathered['plates'][number]): string {
    return `<a class="plate" href="${chapter}.html?entry=${encodeURIComponent(p.id)}"><img src="../${this.esc(p.plate)}" `
      + `alt="" loading="lazy"><span>${this.esc(p.title)}</span></a>`;
  }
  static readonly css = `
.gathering dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 2px 14px; margin: 12px 0 0;
  max-width: 62ch; font: 400 15px/1.5 var(--do); }
.gathering dt { line-height: 2; }
.gathering dd { margin: 0; color: var(--ink); }
.frieze, .book-frieze { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(46%, 150px), 1fr));
  gap: 12px clamp(10px, 2vw, 22px); margin: 16px 0 8px; }
.book-frieze { margin: 8px 0 36px; }
.gathering .plate { display: grid; gap: 4px; color: var(--ink); }
.gathering .plate img { width: 100%; aspect-ratio: 1; object-fit: contain; }
.gathering .plate span { font: 400 14px/1.3 var(--do); color: var(--dim); }
.gathering .plate:is(:hover, :focus-visible) span { color: var(--ink); text-decoration: underline 1px var(--hair); }
`;
}
