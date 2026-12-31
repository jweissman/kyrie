import { useLayoutEffect, useState } from 'react';
import type { ReaderApp } from './reader-app';
import { Spectrum } from './spectrum/spectrum';

// Where the party's aside stands (DR-382): beside the scene where the window has the room for both, the scene keeping
// --scene-least of it, or over the page, the whole window, on any other. Set on the root (data-aside), by which the
// sheets narrow the scene (aside.css), before anything is painted.
export type Standing = 'beside' | 'over';
export class AsideStands {
  // Before play too, wherever the mark is drawn (GameMark.shown): the game's rows alone.
  static readonly before = new Set(['begin', 'company', 'loading', 'book', 'closed']);
  // Which aside the page now has, if any: play's, or the one before play.
  // None on a page opened from another (ReaderApp.apart), which has no game to say anything of; nor in the Spectrum,
  // where the page of how the company stands has what it holds (StandingPage; the owner, 30 December: "we just _do
  // without_ the hamburger or aside menu entirely"; DR-630).
  static of(app: ReaderApp): 'play' | 'before' | undefined {
    const s = app.state;
    if (app.apart || Spectrum.dressed(app)) { return undefined; }
    return s.phase === 'play' ? s.frame ? 'play' : undefined : AsideStands.before.has(s.phase) ? 'before' : undefined;
  }
  // The aside unfolded, or put away, and nothing else of the page changed (but the keys' help, put away).
  static toggled(app: ReaderApp): Pick<ReaderApp['state'], 'aside' | 'help'> {
    const at = AsideStands.of(app);
    return { aside: app.state.aside === at ? undefined : at, help: false };
  }
  // Unfolded with the aim lit in it, from the words that tell of it, until the page next changes.
  static at(app: ReaderApp): Pick<ReaderApp['state'], 'aside' | 'lit'> {
    return { aside: 'play', lit: app.state.frame };
  }
  // As a game is come into, whichever way (taken up again, loaded, begun): left open beside the scene it stands there
  // still, and where it covers the page it is put away, so that the scene is what is seen. Save and quit had put it
  // away as a row of its own foot; pressed in Options since (OR-11377), it left it open, and on a phone Continue came
  // up on the aside, the scene hidden under it.
  static entered(app: ReaderApp, stands = AsideStands.now()): Pick<ReaderApp['state'], 'aside' | 'standing'> {
    return { standing: undefined, aside: stands === 'over' ? undefined : app.state.aside };
  }
  static open(app: ReaderApp): boolean { return !!app.state.aside && app.state.aside === AsideStands.of(app); }
  // Whether it covers the page, whose keys are then its own.
  static covers(app: ReaderApp): boolean { return AsideStands.open(app) && AsideStands.now() === 'over'; }
  static read(name: string): number {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
  }
  // By the window as the zoomed page sees it (Options' size: --z).
  static now(): Standing {
    if (typeof document === 'undefined') { return 'beside'; }
    const wide = innerWidth / (AsideStands.read('--z') || 1) - AsideStands.read('--aside-w');
    return wide >= AsideStands.read('--scene-least') && innerWidth > innerHeight ? 'beside' : 'over';
  }
  // The width the aside takes of the window, none where it is not beside the scene.
  static taken(): number {
    return document.documentElement.dataset.aside === 'beside' ? AsideStands.read('--aside-w') : 0;
  }
  // Whether the scene beside it is left a menu too narrow for a row's title (RowDepths): its intent is drawn, as on a
  // phone. The menu's column is 42 hundredths of the scene (--menu-w), which holds every title from 1100 on.
  static narrows(): boolean {
    return AsideStands.taken() > 0 && innerWidth / (AsideStands.read('--z') || 1) - AsideStands.taken() < 1100;
  }
  private static stand(open: boolean, set: (now: Standing) => void, app: ReaderApp) {
    const root = document.documentElement, now = AsideStands.now(), was = root.dataset.aside;
    if (open) { root.dataset.aside = now; } else { delete root.dataset.aside; }
    set(now);
    // The page's rows are said by the room there now is, in the same frame.
    if (root.dataset.aside !== was) { app.forceUpdate(); }
  }
  static use(app: ReaderApp): Standing {
    const open = AsideStands.open(app), size = app.state.options.size, [stands, set] = useState(AsideStands.now);
    useLayoutEffect(() => {
      const stand = AsideStands.stand.bind(AsideStands, open, set, app);
      stand();
      addEventListener('resize', stand);
      return removeEventListener.bind(window, 'resize', stand);
    }, [open, size]);
    return stands;
  }
}
