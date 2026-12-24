import { useEffect, useRef, type MouseEvent } from 'react';
import type { ReaderApp } from './reader-app';
import { AimSaid } from '../../src/presentation/aim-said';
import { AsideStands } from './aside-stands';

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
  static readonly link = 'a[href^="encyclopedia/"]';
  // A link into the encyclopedia: opened over the page it is on, not followed; one to the aim followed (AimSaid.link)
  // opens the aside with it lit (AsideStands.at).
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
  // The encyclopedia's own way back, said to the game from its frame.
  static away(data: unknown): boolean {
    return typeof data === 'object' && data !== null && (data as { kyrie?: unknown }).kyrie === 'encyclopedia-away';
  }
  static View({ app }: { app: ReaderApp }) {
    const entry = app.state.entry, close = () => app.setState({ entry: undefined });
    const frame = useRef<HTMLIFrameElement>(null);
    useEffect(() => {
      if (!entry) { return undefined; }
      const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
      const said = (m: MessageEvent) => {
        if (m.source === frame.current?.contentWindow && EncyclopediaOverlay.away(m.data)) { close(); }
      };
      window.addEventListener('keydown', key, true);
      window.addEventListener('message', said);
      return () => { window.removeEventListener('keydown', key, true); window.removeEventListener('message', said); };
    });
    if (!entry) { return null; }
    return (
      <div className="enc-overlay enc-frame" data-books="" role="dialog" aria-modal="true" aria-label="The encyclopedia">
        <iframe ref={frame} className="enc-page" src={entry} title="The encyclopedia" />
      </div>
    );
  }
}
