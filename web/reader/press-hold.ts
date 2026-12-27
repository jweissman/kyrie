// A held press, as one control holds it (the engine's Press, OR-1975): a press let go before its time reads what it is
// on; held to its time, it takes it; moved off (a finger scrolling the page) or let go elsewhere, nothing. The same for
// a finger, the mouse and the keys (Enter or Space held down, let up). A click with no press before it (a digit's, an
// assistive technology's activation) reads it, as a tap does. It decides nothing of the game's: what reading and taking
// do are its control's, and the engine's.
// How long it was held is the hand's own time, by the browser's stamp on each event (at), and not only the timer's: on
// a page busy with something else (a map being drawn, on a slow machine) the finger's lifting is heard before a timer
// that was due long since, and a row held twice its time had been read as a tap, and nothing done (OR-12273).
// Kept apart from the page (no DOM, no React) so that a spec can hold it to its contract by a clock of its own.
export interface HoldClock { set: (go: () => void, ms: number) => number; clear: (id: number) => void }
// commit: held to its time, the fill kept full and the control committed before it is taken: the hold's progress is
// never let go before the answer (OR-2225), and holding is not said to have ended (the control's commit ends it).
export interface HoldEnds { read: () => void; take: () => void; holding: (on: boolean) => void; commit: () => void }
export class PressHold {
  // How far a finger may wander while held and still be holding (a scroll is further).
  static readonly slop = 12;
  private timer?: number;
  private from: [number, number] = [0, 0];
  // A press made, whose click (the browser's, after it) is its own and not a second act.
  private pressed = false;
  private source: number | 'key' = 0;
  private since?: number;
  constructor(private readonly ms: number, private readonly ends: HoldEnds,
    private readonly clock: HoldClock = PressHold.window) {}
  static readonly window: HoldClock = { set: PressHold.later, clear: PressHold.clear };
  static later(go: () => void, ms: number): number { return window.setTimeout(go, ms); }
  static clear(id: number) { window.clearTimeout(id); }
  get holding(): boolean { return this.timer !== undefined; }
  // key: held by the keys, which make no click after (the page keeps Enter's and Space's from making one).
  down(x = 0, y = 0, source: number | 'key' = 0, at?: number) {
    if (this.timer !== undefined) { return; }
    this.pressed = source !== 'key';
    this.source = source;
    this.from = [x, y];
    this.since = at;
    this.ends.holding(true);
    this.timer = this.clock.set(() => this.took(), this.ms);
  }
  private took() {
    this.clock.clear(this.timer!);
    this.timer = undefined;
    this.ends.commit(); this.ends.take();
  }
  // Focus can move while a finger stays down (WebKit on creation, OR-10336). Only the initiating
  // pointer can release that hold. Losing the window or removing the control cancels any hold.
  blur(inWindow: boolean) {
    if (!inWindow || this.source === 'key') { this.cancel(); }
  }
  leave(pointer: number) { if (this.source === pointer) { this.cancel(); } }
  move(x: number, y: number, pointer = 0) {
    if (this.source !== pointer || this.timer === undefined) { return; }
    if (Math.hypot(x - this.from[0], y - this.from[1]) > PressHold.slop) { this.cancel(); }
  }
  // Let go: before its time a tap, which reads; after it, nothing more (it was taken), or, its timer not yet heard,
  // taken now. Moved off meanwhile, it was cancelled by the move, which is heard before this.
  up(source: number | 'key' = 0, at?: number) {
    if (this.source !== source || this.timer === undefined) { return; }
    if (at !== undefined && this.since !== undefined && at - this.since >= this.ms) { this.took(); return; }
    this.stop();
    this.ends.read();
  }
  // Let go of without a tap while held: moved off, the page scrolled, the key's focus gone. (A finger lifted leaves the
  // control after it is let go; that is no cancel, and its click is still its own.)
  cancel() {
    if (this.timer === undefined) { return; }
    this.pressed = false;
    this.stop();
  }
  // The browser's click: after a press, its own (already read or taken); with none, an activation of its own, a read.
  clicked() {
    if (this.pressed) { this.pressed = false; return; }
    this.ends.read();
  }
  private stop() {
    this.clock.clear(this.timer!);
    this.timer = undefined;
    this.ends.holding(false);
  }
}
