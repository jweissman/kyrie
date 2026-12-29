import { CommitHold } from './commit-hold';
import { PressTwice } from './press-twice';

// A press is taken once, on the screen it was made on (IG-17, IG-18; the interaction research, doc/architecture/
// mission-21/interaction/). Four guards every screen shares, the title, creation, the scene, talk and the fight:
// - a key held down does its act once: the browser's repeats of Enter, Space or a digit are dropped (held, Enter had
//   talked to the wagoner and then said the first reply and another, unread);
// - a press begun on one screen and let go on the next does nothing there: the click is dropped before the page hears
//   it (a reply that came while the hand was down had put another row under it);
// - the hand that has not moved since the screen changed lights nothing: what it rests on was never pointed at
//   (menu.css, :root[data-still]); it lights again as soon as it moves or presses;
// - a page that came by itself, a fight fought on that has ended, takes no press for a moment: one made then was meant
//   for the page before (an Enter for "Pause combat" had taken "Go on", and how the fight was won was never seen:
//   impatient-presser-v3-8, P44; OR-12812).
// None of them decides anything of the game's: what a press does is still the engine's.
export class PressGuard {
  // The screen the hand went down on (a frame in play, the phase before it), and where the hand was when it changed.
  private static began?: unknown;
  private static rested?: { x: number; y: number };
  private static hand = { x: -1, y: -1 };
  // The screen a press was begun on, once it has changed under the hand: no screen.
  private static readonly stale = Symbol('changed under the hand');
  // How long after a press is let go its click may still come.
  static readonly linger = 600;
  // How long a page that came by itself stands before it takes a press: long enough to see that it is another.
  static readonly moment = 1000;
  // The page's clock, a spec's own there.
  static clock = () => performance.now();
  private static came = Number.NEGATIVE_INFINITY;
  static cameUnasked() { PressGuard.came = PressGuard.clock(); }
  static early(): boolean { return PressGuard.clock() - PressGuard.came < PressGuard.moment; }
  // A row or mark of the party's aside pressed by the hand keeps no focus: Enter then takes the page's lit row, as the
  // page says, where it had pressed the aside's own row again and nothing came of it (impatient-presser-v3-9, P71, P73;
  // OR-12676). Pressed by the keys (a click with no detail), it is still theirs.
  static unfocused(this: void, e: { detail: number; target: EventTarget }) {
    if (e.detail) { (e.target as Element).closest<HTMLElement>('button, a[href]')?.blur(); }
  }
  // The row just taken lets go of the focus before the page it led to is drawn, where that page has no such row. Taken
  // away with the focus on it, the browser had the half-made page styled whole to move the focus off it, a fifth of
  // what drawing a way's page came to (OR-13486).
  static left(taken: string, rows: readonly { id: string }[],
    on = globalThis.document?.activeElement as HTMLElement | null | undefined) {
    if (on?.dataset?.act === taken && !rows.some(r => r.id === taken)) { on.blur(); }
  }
  static attach(screen: () => unknown) {
    window.addEventListener('pointerdown', () => {
      PressGuard.began = PressGuard.early() ? PressGuard.stale : screen();
      delete document.documentElement.dataset.still;
    }, true);
    // Let go without a click (off what it went down on): the press is over all the same, once a click would have come.
    // A touch's click comes after the browser's own pause, not at once (M22's second review: a finger held on the
    // opening's last Continue, lifted over the first scene's rail, opened its Wait lens): it is waited for that long.
    window.addEventListener('pointerup', () => {
      const began = PressGuard.began;
      window.setTimeout(() => { if (PressGuard.began === began) { PressGuard.began = undefined; } }, PressGuard.linger);
    }, true);
    window.addEventListener('pointermove', (e: PointerEvent) => { PressGuard.moved(e.clientX, e.clientY); }, true);
    window.addEventListener('click', (e: MouseEvent) => { PressGuard.clicked(e, screen()); }, true);
    // Before the keys of either page hear it, the painted page's (ReaderKeys) or the Spectrum's (ZxKeys).
    window.addEventListener('keydown', PressGuard.key, true);
  }
  private static key(this: void, e: KeyboardEvent) {
    if (PressGuard.unmeant(e)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }
  private static clicked(e: MouseEvent, screen: unknown) {
    const stale = PressGuard.began !== undefined && PressGuard.began !== screen;
    PressGuard.began = undefined;
    if (stale) { e.preventDefault(); e.stopPropagation(); }
  }
  // The screen changed (a new frame, someone or something turned to): the hand where it rests lights nothing, and a
  // page held for the engine's answer to a long press is let go: this is the answer (CommitHold, OR-2225). A choice
  // read on the screen before is no longer the one just read (PressTwice).
  // A hand still down as it changes made its press on the screen before: its click, when it comes, is dropped (a long
  // press held past its take and let go over the next step of the making had tapped that step's row: the screen
  // is the making's, one for all its steps, so only the change says the press is stale).
  static changed() {
    CommitHold.free(); PressTwice.clear();
    if (PressGuard.began !== undefined) { PressGuard.began = PressGuard.stale; }
    PressGuard.rest();
  }
  // The hand as it rests while what is under it changes, a lens or a turned page as much as a new frame: it has pointed
  // at none of what is drawn there now, until it moves.
  static rest() {
    PressGuard.rested = { ...PressGuard.hand };
    document.documentElement.dataset.still = '';
  }
  // Whether the hand has moved, or pressed, since then: what a row under it asks before it takes the light.
  static points(): boolean { return document.documentElement.dataset.still === undefined; }
  private static moved(x: number, y: number) {
    PressGuard.hand = { x, y };
    const r = PressGuard.rested, root = document.documentElement;
    if (root.dataset.still === undefined || (r && Math.abs(r.x - x) + Math.abs(r.y - y) < 4)) { return; }
    delete root.dataset.still;
  }
  // A way in taken by one press, at once (the owner, 23 November, OR-169: no long presses on the way into the game:
  // the title's Play, how a game begins, creation's rows, the opening's Continue): a click, a tap, the keys' Enter or
  // Space, or an assistive technology's activation, each answered. Every press is its own, however soon after the last:
  // a finger's second tap on the page just drawn, 100 ms after the first and where it fell, is counted by the browser
  // as a double (detail 2) and had been dropped as one (test/set-out-now-browser's phone walk, on presenting); a double
  // click goes on twice, as it would anywhere in play, and Back undoes it. A key held down is still taken once
  // (repeated, above the page's keys).
  static once(go: () => void) { return { onClick: PressGuard.taken.bind(null, go) }; }
  private static taken(go: () => void) { go(); }
  // A key's repeat that would do something again: Enter, Space or a digit, held down.
  static repeated(e: KeyboardEvent): boolean { return e.repeat && PressGuard.does.test(e.key); }
  // A key that does something, pressed as a page has just come by itself.
  static unmeant(e: Pick<KeyboardEvent, 'key'>): boolean {
    return PressGuard.early() && (PressGuard.does.test(e.key) || e.key === 'Escape');
  }
  private static readonly does = /^(Enter| |[1-9])$/;
}
