import { useEffect, type MouseEvent } from 'react';
import type { ReaderApp } from './reader-app';
import type { PageRow } from '../../src/creation/opening-pages';
import { BookEntries } from '../../src/creation/book-entries';
import { Act } from './stage/act';
import { BookPage } from './book-page';
import { PageActs } from './page-acts';

// The encyclopedia while a game is played: an entry opens over the game, in the game, and is put away to go on where
// one was (the owner's play of 10 November: an entry had taken the player out of the game to another page). Since
// OR-8504 (the owner, 13 December: "you still can't see an individual entity's entries") what opens is the entity's
// own page of the book in the frame (BookPage, the engine's BookPages and BookEntries), never a chapter apart in a
// frame of its own: whatever play links to (a creature by its kind, a thing, a name in the told words) opens its own
// entry, and from it the book can be wandered, every page of it over the game. Its rows are the engine's, the frame's
// (OR-8545), the way back to the place among them; on the books' parchment throughout (OR-8507, data-books), never a
// parchment slab on the glass (OR-7203).
export class EncyclopediaOverlay {
  static readonly link = 'a[href^="encyclopedia/"]';
  // A link into the encyclopedia, clicked in play: opened over the game, not followed.
  static caught(app: ReaderApp, e: MouseEvent): void {
    if (app.state.phase !== 'play' || e.metaKey || e.ctrlKey || e.shiftKey) { return; }
    const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>(EncyclopediaOverlay.link);
    if (!a) { return; }
    e.preventDefault();
    app.setState({ entry: EncyclopediaOverlay.address(a.getAttribute('href')!) });
  }
  // The page of the book a link from play names: its entry by the anchor it was linked by (?id=, or #), else the
  // question of the books.
  static address(href: string): string {
    const id = /[?&]id=([^&#]+)/.exec(href)?.[1] ?? /#(.+)$/.exec(href)?.[1];
    return id ? BookEntries.entry(decodeURIComponent(id)) : 'books';
  }
  // Where putting it away goes back to: the page of the Book it was opened from, else the place.
  static back(app: ReaderApp): string | undefined {
    const page = Act.named(app)[app.state.view]?.[0];
    return page ?? app.state.frame?.screen.place.name;
  }
  // A row taken over the game: a page of the book opened where the overlay stands, the way back puts it away, and
  // whatever else its act says (a page opened apart).
  static go(app: ReaderApp, row: PageRow): () => void {
    const act = row.act;
    if (act.kind === 'book') { return () => app.setState({ entry: act.at }); }
    if (act.kind === 'play' || act.kind === 'title') { return () => app.setState({ entry: undefined }); }
    return PageActs.take(app, row);
  }
  static View({ app }: { app: ReaderApp }) {
    const entry = app.state.entry;
    useEffect(() => {
      if (!entry) { return undefined; }
      const key = (e: KeyboardEvent) => {
        if (e.key === 'Escape') { e.stopPropagation(); app.setState({ entry: undefined }); }
      };
      window.addEventListener('keydown', key, true);
      return () => window.removeEventListener('keydown', key, true);
    });
    if (!entry) { return null; }
    return (
      <div className="enc-overlay" data-books="" role="dialog" aria-modal="true" aria-label="The encyclopedia">
        <BookPage.View app={app} at={entry} within={EncyclopediaOverlay.back(app) ?? 'the game'}
          go={EncyclopediaOverlay.go.bind(EncyclopediaOverlay, app)} />
      </div>
    );
  }
}
