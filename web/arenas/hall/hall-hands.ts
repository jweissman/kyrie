import type { Point } from 'kyr-cartographer';

// What a hand asks for, and never by which button or key (DR-703): to use what is at a place, or what is stood by; to
// go to a place; the signature toward one, or before them where no pointer is, or the great spell, by the same held; or
// a blow.
export type Asked = { does: 'use'; at?: Point } | { does: 'signature'; at?: Point; great?: true } | { does: 'go'; at: Point } | { does: 'strike' };
// What the hands ask as a frame begins: each thing asked since the last, in order; and where they are headed, by the
// keys or toward the pointer that leads them, for as long as either is held.
export interface Hand { asked: readonly Asked[]; heading?: Point }
// What the hands are laid on: the element, where a point of it is on the floor, where whoever is walked stands, and
// whether something at a place can be used; whether there is a great spell to let go now; and told of how many times
// nearer is asked for.
interface On { box: HTMLElement; square(view: Point): Point; stands(): Point; uses(at: Point): boolean;
  great(): boolean;
  nearer(times: number): void; other(key: string): void; tabs(): boolean }

// The mouse alone is enough, and so are the keys: the primary button uses, the secondary goes, or leads while it is
// held, the tertiary or Q is the signature, or held the great spell, and the wheel brings the floor nearer; W, A, S, D
// or the arrows walk, E uses what is by them, and the space bar strikes. Nothing is done as an event comes: it is kept,
// and read at the head of the next frame.
export class HallHands {
  private asked: Asked[] = [];
  private readonly held = new Set<string>();
  // Where the pointer is, once there is one; and since when it has led, or may.
  private over?: Point;
  private leads?: { since: number; from: Point; sure: boolean };
  // Since when what lets the signature go is held, while there is a great spell too: for so long, and it is that one.
  private calls: number | undefined;
  private static readonly great = 280;
  // How long the secondary is held, or how far it is drawn, before it leads and is no press.
  private static readonly holds = 160;
  private static readonly slip = 8;
  // Nearer than this to where they stand, in squares, the pointer leads nowhere.
  private static readonly near = 0.3;
  private static readonly ways: Readonly<Record<string, Point>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  private static readonly sizes: Readonly<Record<string, number>> = { '+': 1.25, '=': 1.25, '-': 0.8, _: 0.8 };
  // Told once that they are done with: nothing is heard of any more.
  private readonly ends = new AbortController();
  constructor(private readonly on: On) {
    const { box } = on, { signal } = this.ends;
    // By the mouse's own events and not the pointer's, which say nothing of a second button pressed while one is held.
    box.addEventListener('mousedown', this.pressed.bind(this), { signal });
    window.addEventListener('mousemove', e => { this.over = this.at(e); }, { signal });
    window.addEventListener('mouseup', this.raised.bind(this), { signal });
    box.addEventListener('contextmenu', e => { e.preventDefault(); }, { signal });
    box.addEventListener('auxclick', e => { e.preventDefault(); }, { signal });
    box.addEventListener('wheel', this.wheeled.bind(this), { passive: false, signal });
    for (const [name, does] of [['touchstart', this.touched], ['touchmove', this.touched], ['touchend', this.let],
      ['touchcancel', this.let]] as const) { box.addEventListener(name, does.bind(this), { passive: false, signal }); }
    window.addEventListener('keydown', this.keyed.bind(this), { signal });
    window.addEventListener('keyup', e => { this.held.delete(e.code); if (e.code === 'KeyQ') { this.called(); } }, { signal });
    window.addEventListener('blur', () => { this.held.clear(); [this.leads, this.calls] = [undefined, undefined]; }, { signal });
  }
  lets(): void { this.ends.abort(); }
  private at({ clientX, clientY }: { clientX: number; clientY: number }): Point {
    const { left, top } = this.on.box.getBoundingClientRect();
    return [clientX - left, clientY - top];
  }
  private raised({ button }: MouseEvent): void {
    if (button === 2) { this.let(); }
    if (button === 1) { this.called(); }
  }
  // The signature goes off as the key goes down; and where there is a great spell too, as it comes up again.
  private calling(since: number): void { if (this.on.great()) { this.calls = since; } else { this.ask('signature'); } }
  private called(): void {
    if (this.calls === undefined) { return; }
    this.calls = undefined;
    this.ask('signature');
  }
  private ask(does: 'use' | 'go' | 'signature'): void {
    const at = this.over && this.on.square(this.over);
    if (does !== 'go') { this.asked.push({ does, at }); } else if (at) { this.asked.push({ does, at }); }
  }
  private pressed(e: MouseEvent): void {
    // Without this the middle button starts the browser's own scrolling, on Windows.
    if (e.button === 1) { e.preventDefault(); }
    this.over = this.at(e);
    if (e.button === 0) { this.ask('use'); }
    if (e.button === 1) { this.calling(e.timeStamp); }
    if (e.button === 2) { this.goes(e.timeStamp); }
  }
  // Gone to at once; and led from there, if the button stays down.
  private goes(since: number): void {
    this.ask('go');
    this.leads = { since, from: this.over!, sure: false };
  }
  // A finger uses what it is laid on, and on bare floor it is the secondary button.
  private touched(e: TouchEvent): void {
    const [finger] = e.touches;
    e.preventDefault();
    if (!finger) { return; }
    this.over = this.at(finger);
    if (e.type !== 'touchstart') { return; }
    if (this.on.uses(this.on.square(this.over))) { this.ask('use'); } else { this.goes(e.timeStamp); }
  }
  // Let go: one who was led stands, and one who was sent goes on.
  private let(): void { this.leads = undefined; }
  private wheeled(e: WheelEvent): void {
    e.preventDefault();
    const by = e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 0.01 : 0.0017);
    this.on.nearer(Math.exp(-Math.max(-0.7, Math.min(0.7, by))));
  }
  private keyed(e: KeyboardEvent): void {
    if (e.altKey || e.ctrlKey || e.metaKey) { return; }
    const { ways, sizes } = HallHands, size = sizes[e.key], button = e.target instanceof HTMLButtonElement;
    // Tab is a key of the hall's while there is nothing in it to be gone through.
    if (e.code in ways || size || (e.code === 'Space' && !button) || (e.code === 'Tab' && this.on.tabs())) {
      e.preventDefault();
    }
    if (e.code in ways) { this.held.add(e.code); return; }
    if (size) { this.on.nearer(size); return; }
    if (e.repeat) { return; }
    if (e.code === 'Space' && !button) { this.asked.push({ does: 'strike' }); }
    else if (e.code === 'KeyE') { this.asked.push({ does: 'use' }); }
    else if (e.code === 'KeyQ') { this.calling(e.timeStamp); }
    else { this.on.other(e.code); }
  }
  // All that is asked as a frame begins, and no longer kept.
  read(now: number): Hand {
    if (this.calls !== undefined && now - this.calls >= HallHands.great) {
      this.calls = undefined;
      this.asked.push({ does: 'signature', at: this.over && this.on.square(this.over), great: true });
    }
    const { asked } = this;
    this.asked = [];
    return { asked, heading: this.walks() ?? this.led(now) };
  }
  private walks(): Point | undefined {
    const ways = [...this.held].map(k => HallHands.ways[k]!);
    const [x, y] = [0, 1].map(i => Math.sign(ways.reduce((n, w) => n + w[i]!, 0))) as [number, number];
    return x || y ? [x, y] : undefined;
  }
  // Toward the pointer as it is now: where it is on the floor moves on as they do, and is asked of each frame anew.
  private led(now: number): Point | undefined {
    const { leads, over } = this;
    if (!leads || !over) { return undefined; }
    leads.sure ||= now - leads.since > HallHands.holds
      || Math.hypot(over[0] - leads.from[0], over[1] - leads.from[1]) > HallHands.slip;
    if (!leads.sure) { return undefined; }
    const [x, y] = this.on.square(over), [sx, sy] = this.on.stands(), to: Point = [x - sx, y - sy];
    return Math.hypot(...to) > HallHands.near ? to : [0, 0];
  }
}
