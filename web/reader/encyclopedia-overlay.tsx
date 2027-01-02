import { useEffect, useRef, type MouseEvent } from 'react';
import type { ReaderApp } from './reader-app';
import { AimNamed } from '../../src/presentation/aim-named';
import { AimSaid } from '../../src/presentation/aim-said';
import { KnownEntry } from '../../src/creation/known-entry';
import { ArenasAhead } from './arenas-ahead';
import { AsideStands } from './aside-stands';
import { BookPage } from './book-page';
import { Walked } from './walked';

// The encyclopedia while a game is played, and from the title and Options (PageActs' read, OR-8653): an entry opens over
// the game, in the game, and is put away to go on where one was (the owner's play of 10 November: an entry had taken the player out of the game to another page). What opens
// is the one encyclopedia, the books' own pages (encyclopedia/), at the entry play linked to (the front door's ?id=
// takes it to its own reading view): its rail of books and chapters, its front door, and its chapter listings
// (the owner, 14 December: "it shouldn't have to use the menu action items to
// navigate … there can still be big group views … we shouldn't lose the top Rail … a link somewhere back to the
// encyclopedia front door"). Opened over the game, its own way back puts it away (it says so to the game: .within,
// EncyclopediaHtml.within), as Escape does; the page adds no control of its own (test/small/page-controls). On the
// books' parchment throughout (OR-8507), never a slab on the glass.
export class EncyclopediaOverlay {
  static readonly link = `a[href^="encyclopedia/"], a[href^="${AimNamed.link}"]`;
  // A link into the encyclopedia: opened over the page it is on, not followed; one to the aim followed (AimSaid.link)
  // opens the aside with it lit (AsideStands.at). One to someone or somewhere the company knows of (AimNamed.link)
  // opens their page, which the engine makes of the frame (KnownEntry), drawn by the page itself on the same paper.
  static caught(app: ReaderApp, e: MouseEvent): void {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
    if ((e.target as HTMLElement).closest?.(`a[href="${AimSaid.link}"]`)) {
      e.preventDefault();
      app.setState(AsideStands.at(app));
      return;
    }
    const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>(EncyclopediaOverlay.link);
    if (!a) { return; }
    e.preventDefault();
    app.setState({ entry: a.getAttribute('href')! });
  }
  // The arenas are opened over the title in the same way (DR-686), a page of their own in the dark, not on the books' paper.
  private static readonly arenas = 'arenas/';
  // The page's own way back, said to the game from its frame.
  static away(data: unknown): boolean {
    return typeof data === 'object' && data !== null
      && ['encyclopedia-away', 'arenas-away'].includes(String((data as { kyrie?: unknown }).kyrie));
  }
  static View({ app }: { app: ReaderApp }) {
    const entry = app.state.entry, ahead = ArenasAhead.use(app), close = () => app.setState({ entry: undefined });
    const frame = useRef<HTMLIFrameElement>(null);
    // Put away, the keys are where they were before it was opened: on the mark that opened it.
    useEffect(() => {
      const from = document.activeElement;
      return entry ? () => { if (from instanceof HTMLElement) { from.focus({ preventScroll: true }); } } : undefined;
    }, [entry]);
    useEffect(() => {
      if (!entry) { return undefined; }
      const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
      const said = (m: MessageEvent) => {
        if (m.source !== frame.current?.contentWindow) { return; }
        if (EncyclopediaOverlay.away(m.data)) { close(); } else if (Walked.begins(m.data)) { location.href = Walked.address; }
      };
      window.addEventListener('keydown', key, true);
      window.addEventListener('message', said);
      return () => { window.removeEventListener('keydown', key, true); window.removeEventListener('message', said); };
    });
    // Begun unseen, it is told as it is shown; one that is not there yet finds that it is seen as it begins.
    useEffect(() => {
      if (entry === ArenasAhead.page) { frame.current?.contentWindow?.postMessage(ArenasAhead.shown, '*'); }
    }, [entry]);
    if (!entry) {
      return ahead ? <div key={ArenasAhead.page} className="enc-ahead" data-ahead="" aria-hidden="true">
        <iframe ref={frame} className="enc-page" src={ArenasAhead.page} tabIndex={-1} title="" /></div> : null;
    }
    if (AimNamed.id(entry) !== undefined) {
      const known = app.state.frame && KnownEntry.page(app.state.frame.screen, entry, app.state.options);
      return known ? <div className="enc-overlay" data-books="" role="dialog" aria-modal="true" aria-label={known.ask}>
        <BookPage.View app={app} at={entry} within={known.ask} known={known} go={() => close} /></div> : null;
    }
    const books = !entry.startsWith(EncyclopediaOverlay.arenas), name = books ? 'The encyclopedia' : 'The great hall';
    return (
      <div key={entry} className="enc-overlay enc-frame" {...books ? { 'data-books': '' } : {}} role="dialog" aria-modal="true" aria-label={name}>
        <iframe ref={frame} className="enc-page" src={entry} title={name} />
      </div>
    );
  }
}
