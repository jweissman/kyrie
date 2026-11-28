import { PressHold, type HoldClock } from './press-hold';

// A long press accepted is committed, visibly, until the engine answers (the owner, 28 November, evening, OR-2225:
// "Long-presses, if accepted, need to shift the row visibly into a 'committed' state, and arguably the whole menu into
// a disable state, although I don't want to invite any issues from timing there and not re-enabling it ... it's
// jarring to see the UI apparently 'lose' the progress you've made holding the thing"). The control taken keeps its
// fill, full (HeldPress: data-committed), and the page is held: nothing on it takes a press or a key's choosing, and
// it is drawn so (data-held, as play's stage is while busy: row.css). Released three ways, and never left held:
// - the engine's next screen (PressGuard.changed: a new frame, the next step of the making);
// - the control taken gone from the page (the page it was on gave way to another);
// - a timeout, which says so: no answer came, and the page is free again.
// It decides nothing of the game's: what the press does is the engine's.
export class CommitHold {
  // How long a page is held for an answer before it is let go. An answer is milliseconds (a step of the making) or
  // the next page at once (setting out goes to its loading page); five seconds is far past either, and short enough
  // that a page that missed its answer is not left for dead.
  static readonly ms = 5000;
  // How long the word that no answer came stays.
  static readonly told = 4000;
  static readonly said = 'No answer came. The choice is free again.';
  static clock: HoldClock = PressHold.window;
  // The control committed, and what lets it go.
  private static owner?: object;
  private static release?: () => void;
  private static timer?: number;
  private static saying?: number;
  // Whether the word that no answer came is said now.
  static late = false;
  private static readonly heard = new Set<() => void>();
  static get held(): boolean { return CommitHold.owner !== undefined; }
  // A control committed (owner: the control, release: its own state let go): the page held until it is released.
  static hold(owner: object, release: () => void) {
    CommitHold.free();
    CommitHold.owner = owner; CommitHold.release = release; CommitHold.quiet();
    CommitHold.timer = CommitHold.clock.set(CommitHold.timedOut, CommitHold.ms);
    CommitHold.mark(true);
    CommitHold.tell();
  }
  // Released: by the engine's next screen (any owner), or by the control taken, gone (its owner alone).
  static free(owner?: object) {
    if (CommitHold.owner === undefined || (owner && owner !== CommitHold.owner)) { return; }
    if (CommitHold.timer !== undefined) { CommitHold.clock.clear(CommitHold.timer); }
    const release = CommitHold.release!;
    CommitHold.owner = undefined; CommitHold.release = undefined; CommitHold.timer = undefined;
    release();
    CommitHold.mark(false);
    CommitHold.tell();
  }
  private static readonly timedOut = () => {
    CommitHold.timer = undefined;
    CommitHold.free();
    CommitHold.late = true;
    CommitHold.saying = CommitHold.clock.set(CommitHold.quieted, CommitHold.told);
    CommitHold.tell();
  };
  private static readonly quieted = () => {
    CommitHold.saying = undefined; CommitHold.late = false; CommitHold.tell();
  };
  private static quiet() {
    if (CommitHold.saying !== undefined) { CommitHold.clock.clear(CommitHold.saying); }
    CommitHold.saying = undefined; CommitHold.late = false;
  }
  // Who draws the held page (the word that no answer came): told at every change.
  static listen(heard: () => void): () => void {
    CommitHold.heard.add(heard);
    return CommitHold.unheard.bind(null, heard);
  }
  private static unheard(heard: () => void) { CommitHold.heard.delete(heard); }
  private static tell() { for (const h of [...CommitHold.heard]) { h(); } }
  // The page marked held (row.css: :root[data-held]), and the keys' choosing kept from it meanwhile.
  private static mark(on: boolean) {
    if (typeof document === 'undefined') { return; }
    const root = document.documentElement;
    if (on) {
      root.dataset.held = '';
      window.addEventListener('keydown', CommitHold.key, true);
    } else {
      delete root.dataset.held;
      window.removeEventListener('keydown', CommitHold.key, true);
    }
  }
  // A key that would choose (Enter, Space, a digit) does nothing while the page is held.
  private static readonly key = (e: KeyboardEvent) => {
    if (/^(Enter| |[0-9])$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); }
  };
}
