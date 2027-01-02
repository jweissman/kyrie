import type { Point } from 'kyr-cartographer';
import type { ArenaView } from './arena-view';
import { OwnEyes } from './own-eyes';

interface Finger { at: Point; id: number }
// What the hands ask for: a point of the view looked at, under the mouse; one pressed; a way to walk, by the keys; and
// that the picture has been moved by hand; a blow struck; and whatever is stood by put to its use.
interface Told { look(at: Point): void; press(at: Point): void; walk(to: Point): void; moved(): void;
  // Whether the place is of solids, which can be seen from within.
  solid(): boolean;
  // Which way whoever is walked there faces.
  faces(): number | undefined;
  // From their own eyes: the head has been turned; and what is looked at is pressed.
  turned(): void; takes(): void;
  strike(): void; use(): void; frames(): void; effects(): void }

// How an arena is gone about by hand: dragged by the mouse or a finger; brought nearer or further by the wheel, by two
// fingers on a trackpad or on the glass, by + and -, and by pressing twice, always about where the hand is; and whoever
// is there is walked by the arrows, or by W, A, S and D, slowly with Shift held, strikes by the space bar, and uses
// what is before them by E.
export class ArenaHands {
  private readonly down: Finger[] = [];
  // Whether what is under the hand has been dragged, so that letting go is no press; and how it was last going, in
  // points and in times nearer to a millisecond.
  private dragged = false;
  private going = { x: 0, y: 0, nearer: 0, when: 0 };
  private start: Point = [0, 0];
  private press = { at: [0, 0] as Point, when: 0 };
  // Where the mouse is, if it is over the picture.
  private over?: Point;
  // How far a hand may slip and still be pressing; and how soon a second press makes two of them, how near the first.
  private static readonly slip = 6;
  private static readonly twice = { soon: 320, near: 24 };
  private static readonly ways: Readonly<Record<string, Point>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  private readonly held = new Set<string>();
  // With Shift held they walk, at so much of their full pace.
  private static readonly walks = 0.34;
  private slow = false;
  private lent = false;
  // How far the wheel has been turned past the nearest, or back from their own eyes; and how far is through.
  private pushed = 0;
  private static readonly through = 0.12;
  private static readonly keys: Readonly<Record<string, number>> = { '+': 1.35, '=': 1.35, '-': 1 / 1.35, _: 1 / 1.35 };
  constructor(private readonly view: ArenaView, private readonly told: Told) { this.takes(); }
  // Whether anything of the hands is heard here: not while the page is lent to a run, whose own hands are heard then.
  private heard = new AbortController();
  lets(): void {
    this.heard.abort();
    this.held.clear();
    this.down.splice(0);
    [this.over, this.slow] = [undefined, false];
  }
  takes(): void {
    const { view: { box } } = this, { signal } = this.heard = new AbortController();
    box.addEventListener('pointerdown', this.pressed.bind(this), { signal });
    box.addEventListener('pointermove', this.moved.bind(this), { signal });
    for (const ends of ['pointerup', 'pointercancel'] as const) {
      box.addEventListener(ends, this.let.bind(this), { signal });
    }
    box.addEventListener('pointerleave', () => { this.over = undefined; }, { signal });
    box.addEventListener('wheel', this.wheeled.bind(this), { passive: false, signal });
    window.addEventListener('keydown', this.keyed.bind(this), { signal });
    window.addEventListener('keyup', e => { if (this.held.delete(e.code) || this.paced(e)) { this.headed(); } },
      { signal });
    window.addEventListener('blur', () => { this.held.clear(); this.headed(); }, { signal });
  }
  // What the hand is over is looked at again, the view having moved under it.
  again(): void { if (this.over && !this.down.length) { this.told.look(this.over); } }
  private at(e: MouseEvent): Point {
    const { left, top } = this.view.box.getBoundingClientRect();
    return [e.clientX - left, e.clientY - top];
  }
  // The middle of the fingers down, and how far apart they are.
  private get hold(): { at: Point; apart: number } {
    const [a, b] = this.down;
    if (!b) { return { at: a!.at, apart: 1 }; }
    return { at: [(a!.at[0] + b.at[0]) / 2, (a!.at[1] + b.at[1]) / 2],
      apart: Math.max(20, Math.hypot(a!.at[0] - b.at[0], a!.at[1] - b.at[1])) };
  }
  private pressed(e: PointerEvent): void {
    if (OwnEyes.asked) {
      if (document.pointerLockElement && !e.button) { this.told.takes(); } else { this.lends(); }
      return;
    }
    if (e.button || this.down.length > 1) { return; }
    this.view.box.setPointerCapture(e.pointerId);
    this.view.lens.stop();
    this.dragged = this.down.length > 0;
    this.start = this.at(e);
    this.down.push({ id: e.pointerId, at: this.start });
    this.going = { x: 0, y: 0, nearer: 0, when: e.timeStamp };
  }
  private moved(e: PointerEvent): void {
    if (OwnEyes.asked) { this.looked(e); return; }
    const at = this.at(e), finger = this.down.find(f => f.id === e.pointerId);
    if (e.pointerType === 'mouse') { this.over = at; }
    if (!finger) { this.again(); return; }
    if (!this.dragged && Math.hypot(at[0] - this.start[0], at[1] - this.start[1]) < ArenaHands.slip) { return; }
    this.dragged = true;
    const was = this.hold;
    finger.at = at;
    const { at: to, apart } = this.hold, times = apart / was.apart, ms = Math.max(1, e.timeStamp - this.going.when);
    this.view.lens.drag(was.at, to, times);
    this.view.wake();
    this.told.moved();
    // How it is going, the last few moves together: one alone is as uneven as the hand's own reports.
    const part = Math.min(1, ms / 40), { x, y, nearer } = this.going;
    const [dx, dy, dn] = [[x, to[0] - was.at[0]], [y, to[1] - was.at[1]], [nearer, Math.log(times)]]
      .map(([old, now]) => old! + (now! / ms - old!) * part);
    this.going = { x: dx!, y: dy!, nearer: dn!, when: e.timeStamp };
  }
  private let(e: PointerEvent): void {
    const i = this.down.findIndex(f => f.id === e.pointerId);
    if (i < 0) { return; }
    const { at } = this.hold, { x, y, nearer, when } = this.going, still = e.timeStamp - when > 60;
    this.down.splice(i, 1);
    if (this.dragged) {
      // One finger of two let go: the other goes on dragging, and the sizing ends where it is.
      if (!this.down.length || nearer) {
        this.view.lens.let(still || this.down.length ? [0, 0] : [x, y], still ? 0 : nearer, at);
      }
      this.going = { x: 0, y: 0, nearer: 0, when: e.timeStamp };
      this.view.wake();
    } else if (e.type === 'pointerup') { this.once(this.at(e), e.timeStamp); }
  }
  // Pressed: looked at; pressed again there at once, nearer by twice, or from the nearest back to the whole of it.
  private once(at: Point, when: number): void {
    const { twice } = ArenaHands, { at: was, when: then } = this.press, { lens } = this.view;
    if (when - then < twice.soon && Math.hypot(at[0] - was[0], at[1] - was[1]) < twice.near) {
      this.press.when = 0;
      lens.nearer(lens.scale > lens.greatest * 0.99 ? 0.001 : 2, at);
      this.view.wake();
      return;
    }
    this.press = { at, when };
    this.told.press(at);
  }
  private wheeled(e: WheelEvent): void {
    e.preventDefault();
    // A trackpad's pinch comes as a wheel with Control held, in smaller steps; some mice count in lines.
    const by = e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 0.01 : 0.0017);
    if (this.past(by)) { return; }
    this.told.moved();
    this.view.lens.nearer(Math.exp(-Math.max(-0.7, Math.min(0.7, by))), this.at(e));
    this.view.wake();
  }
  // As near as it comes from above, and nearer still: into their own eyes; and out of them again. A wheel tells of many
  // small turns or of few great ones, and so they are added up. Whether the turn is taken so.
  private past(by: number): boolean {
    const { lens } = this.view, { asked } = OwnEyes;
    if (!asked && (by > 0 || lens.going < lens.greatest * 0.999 || !this.told.solid())) {
      this.pushed = 0;
      return false;
    }
    this.pushed = Math.max(0, this.pushed + (asked ? by : -by));
    if (this.pushed < ArenaHands.through) { return true; }
    this.eyes(!asked);
    return true;
  }
  // The way the keys held down now ask for, told again to whoever walks there.
  headed(): void {
    const ways = [...this.held].map(k => ArenaHands.ways[k]!);
    const [x, y] = [0, 1].map(i => Math.sign(ways.reduce((n, w) => n + w[i]!, 0))) as [number, number];
    const by = this.slow ? ArenaHands.walks / (Math.hypot(x, y) || 1) : 1;
    this.told.walk(OwnEyes.way([x * by, y * by]));
  }
  // Whether Shift has gone down or up, while a way is asked for.
  private paced({ shiftKey }: KeyboardEvent): boolean {
    const turned = shiftKey !== this.slow;
    this.slow = shiftKey;
    return turned && this.held.size > 0;
  }
  // Into their own eyes, where the mouse is lent to them, and out again (OwnEyes).
  private eyes(asked = !OwnEyes.asked): void {
    this.pushed = 0;
    OwnEyes.ask(asked, this.told.faces());
    if (asked) { this.lends(); } else { document.exitPointerLock(); }
    this.headed();
    this.view.wake();
  }
  // Asked for again at a press, as a browser lends the mouse only after one.
  private lends(): void {
    if (document.pointerLockElement) { return; }
    void Promise.resolve(this.view.box.requestPointerLock()).catch(() => undefined);
  }
  // As the mouse is lent, or given back, it is told of as having leapt: that is no turn of the head.
  private looked({ movementX, movementY }: PointerEvent): void {
    const lent = !!document.pointerLockElement, leapt = lent !== this.lent || Math.hypot(movementX, movementY) > 240;
    this.lent = lent;
    if (leapt) { return; }
    OwnEyes.turn(movementX * 0.0026, -movementY * 0.0022);
    if (this.held.size) { this.headed(); }
    this.told.turned();
    this.view.wake();
  }
  private keyed(e: KeyboardEvent): void {
    const times = ArenaHands.keys[e.key], { box, lens } = this.view;
    if (e.altKey || e.ctrlKey || e.metaKey) { return; }
    if (this.paced(e)) { this.headed(); }
    if (e.code in ArenaHands.ways) {
      e.preventDefault();
      if (!e.repeat) { this.view.frames.presses.heard(e.timeStamp); }
      this.held.add(e.code);
      this.headed();
      return;
    }
    if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); this.told.strike(); return; }
    if (e.code === 'KeyE') { if (!e.repeat) { this.told.use(); } return; }
    if (e.code === 'KeyV' && !e.repeat && this.told.solid()) { this.eyes(); return; }
    if (e.code === 'KeyF') { this.told.frames(); }
    if (e.code === 'KeyX' && !e.repeat) { this.told.effects(); }
    if (!times) { return; }
    e.preventDefault();
    lens.nearer(times, this.over ?? [box.clientWidth / 2, box.clientHeight / 2]);
    this.view.wake();
  }
}
