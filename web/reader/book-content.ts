import type { ReaderApp } from './reader-app';
import type { BookData } from '../../src/presentation/books';
import type { BookSources } from '../../src/creation/book-pages';

// The encyclopedia's content for the book in the frame (OR-8504): written at the site's build beside the book apart
// (encyclopedia/book.js, EncyclopediaData) and read once, the first time the books are opened; until it comes, the
// engine's page for a subject says it waits. A script that sets it, not a fetch, so that a page opened from its file
// (the contact sheets', a reader's own copy) reads it as a page served does. Kept for the page's life, never in the
// browser's storage.
export class BookContent {
  static readonly src = 'encyclopedia/book.js';
  private static asked = false;
  static load(app: ReaderApp): void {
    if (app.state.bookData || BookContent.asked || typeof document === 'undefined') { return; }
    BookContent.asked = true;
    const script = document.createElement('script');
    script.src = BookContent.src; script.async = true;
    script.addEventListener('load', BookContent.read.bind(BookContent, app));
    script.addEventListener('error', BookContent.failed.bind(BookContent, script));
    document.head.append(script);
  }
  private static read(app: ReaderApp): void {
    const bookData = (globalThis as { kyrieBook?: BookData }).kyrieBook;
    if (bookData) { app.setState({ bookData }); }
  }
  // Not come (offline, a page built without the book): asked again the next time the books open.
  private static failed(script: HTMLScriptElement): void { BookContent.asked = false; script.remove(); }
  // Read again, the author's server having rebuilt it from a changed file (AuthorLink, OR-9994): the page drawn anew
  // where it stands, once the new content has come.
  static reread(app: ReaderApp, stamp: string): void {
    if (typeof document === 'undefined') { return; }
    const script = document.createElement('script');
    script.src = `${BookContent.src}?${encodeURIComponent(stamp)}`; script.async = true;
    script.addEventListener('load', () => { script.remove(); BookContent.read(app); });
    script.addEventListener('error', () => { script.remove(); });
    document.head.append(script);
  }
  // What the engine's pages of the book read from, as it has come; and where the author's checkout is, where the
  // author's server told it and Options shows the sources.
  static sources(app: ReaderApp): BookSources {
    return { catalog: app.state.catalog, book: app.state.bookData,
      ...app.state.authoring && app.state.options.sources === 'shown' ? { authoring: app.state.authoring } : {} };
  }
}
