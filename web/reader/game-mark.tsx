import { Pressable } from './pressable';
import type { ReaderApp } from './reader-app';
import { OpeningPages, type PageRow } from '../../src/creation/opening-pages';
import { AsideStands } from './aside-stands';
import { PageActs } from './page-acts';
import { PressGuard } from './press-guard';

// The way to the party's aside, always in view (DR-382; the owner, 28 December, the third time of asking: "The 'Game
// [hamburger]' at the top of every page is immersion breaking … It needs to just be a hamburger"): three short lines in
// the window's top right corner, no word drawn, the engine's (OpeningPages.mark) said to a reader. Pressed, the aside
// unfolds, or is put away, by the same mark in the same corner; Escape does the same where nothing nearer is open. The
// game's own rows are at its foot, on every page of play (OR-4480: "I got pretty frustrated not being able to find the
// options page"). No opportunity, so no colour of the Atlas's, and nothing marked on it: what is new is marked within,
// by the aim (AsideView.Aim; the owner, 28 December: "Why is there a notification on the hamburger, is there something
// you're supposed to do?").
export class GameMark {
  // On every page of play, and on every page before it but the title, whose rows hold Options already (the owner,
  // 30 November, night: Options, and the crystal ball, reachable from every page, two presses at most): how a life
  // begins, its making, the wait, the encyclopedia, the game put away.
  static shown(app: ReaderApp): boolean { return !!AsideStands.of(app); }
  static row(app: ReaderApp): PageRow { return app.state.phase === 'play' ? OpeningPages.mark : OpeningPages.markBefore; }
  // within: drawn in the aside, while it is unfolded; the page's own is not drawn then.
  static View({ app, within = false }: { app: ReaderApp; within?: boolean }) {
    const open = AsideStands.open(app), row = GameMark.row(app);
    if (!GameMark.shown(app) || open !== within) { return null; }
    return <Pressable.View form="corner" data-control="game-mark" data-action={row.id}
      aria-label={row.said ?? row.label} aria-expanded={open} {...PressGuard.once(PageActs.take(app, row))}>
      <GameMark.Lines /></Pressable.View>;
  }
  // Three short lines, the mark a reader of any game knows for its menu.
  static Lines() {
    return <svg className="game-mark-lines" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
      <path d="M2 4.5h14M2 9h14M2 13.5h14" /></svg>;
  }
}
