import type { ReaderApp } from './reader-app';
import { BookContent } from './book-content';
import { SourceLinks } from '../../src/presentation/source-links';

// The author's own server (scripts/author-serve.ts, OR-9994, the owner's rope-works): where the page is served by it,
// it says where the checkout is (__author), and Options then offers the books' sources; and it says when it has
// rebuilt the books from a changed file (__stamp), and the book is read again where it stands, the page kept. Asked
// only of a server on this machine; the site on Pages has neither, and is never asked.
export class AuthorLink {
  static readonly every = 500;
  private static seen = '';
  static local(host: string): boolean { return host === 'localhost' || host === '127.0.0.1' || host === '[::1]'; }
  static probe(app: ReaderApp): void {
    if (typeof location === 'undefined' || !AuthorLink.local(location.hostname)) { return; }
    fetch('__author').then(r => r.ok ? r.json() : undefined).then((told: unknown) => {
      const authoring = SourceLinks.authoring(told);
      if (!authoring) { return; }
      app.setState({ authoring });
      setInterval(AuthorLink.watch.bind(AuthorLink, app), AuthorLink.every);
    }).catch(AuthorLink.none);
  }
  private static none(): void { /* not the author's server: nothing offered */ }
  private static watch(app: ReaderApp): void {
    fetch('__stamp').then(r => r.text()).then(stamp => {
      if (AuthorLink.seen && stamp && stamp !== AuthorLink.seen) { BookContent.reread(app, stamp); }
      AuthorLink.seen = stamp || AuthorLink.seen;
    }).catch(AuthorLink.none);
  }
}
