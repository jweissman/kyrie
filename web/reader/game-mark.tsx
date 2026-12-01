import type { ReaderApp } from './reader-app';
import { OpeningPages } from '../../src/creation/opening-pages';
import { PageActs } from './page-acts';
import { PressGuard } from './press-guard';

// The way out of play, always in view (the owner, 29 November, night, OR-4480: "I got pretty frustrated not being able
// to find the options page or 'start a new life' for a character; resorted to hard-refresh"): the engine's quiet mark
// (OpeningPages.mark), drawn small in the frame's top right corner on every page of play, which opens the game's own
// page (OpeningPages.game: Continue, Options, A new life, Save and quit). Never a row among the four, no colour of the
// Atlas's (it is no opportunity), its words neutral; Escape opens the same page where nothing nearer is open.
export class GameMark {
  // On every page of play, and on every page before it but the title, whose rows hold Options already (the owner,
  // 30 November, night: Options, and the crystal ball, reachable from every page, two presses at most): how a life
  // begins, its making, the wait, the encyclopedia, the game put away.
  static readonly before = new Set(['begin', 'company', 'loading', 'book', 'closed']);
  static shown(app: ReaderApp): boolean {
    return app.state.phase === 'play' && !!app.state.frame || GameMark.before.has(app.state.phase);
  }
  static View({ app }: { app: ReaderApp }) {
    if (!GameMark.shown(app)) { return null; }
    const row = OpeningPages.mark;
    return <button type="button" className="game-mark" data-control="game-mark" data-action={row.id}
      aria-label={row.said} {...PressGuard.once(PageActs.take(app, row))}>
      <GameMark.Lines />{row.label}</button>;
  }
  // Three short lines, the mark a reader of any game knows for its menu.
  static Lines() {
    return <svg className="game-mark-lines" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M1.5 3h9M1.5 6h9M1.5 9h9" /></svg>;
  }
}
