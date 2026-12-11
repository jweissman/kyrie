import type { ReaderApp } from './reader-app';
import type { BookData } from '../../src/presentation/books';
import type { BookSources } from '../../src/creation/book-pages';

// The encyclopedia's content for the book in the frame (OR-8504): written at the site's build beside the book apart
// (encyclopedia/book.json, EncyclopediaData) and fetched once, the first time the books are opened; until it comes,
// the engine's page for a subject says it waits. Kept for the page's life, never in the browser's storage.
export class BookContent {
  static readonly href = 'encyclopedia/book.json';
  private static asked?: Promise<void>;
  static load(app: ReaderApp): void {
    if (app.state.bookData || BookContent.asked) { return; }
    BookContent.asked = fetch(BookContent.href).then(r => r.ok ? r.json() as Promise<BookData> : undefined)
      .then(bookData => { if (bookData) { app.setState({ bookData }); } }).catch(() => undefined)
      .finally(() => { if (!app.state.bookData) { BookContent.asked = undefined; } });
  }
  // What the engine's pages of the book read from, as it has come.
  static sources(app: ReaderApp): BookSources {
    return { catalog: app.state.catalog, book: app.state.bookData };
  }
}
