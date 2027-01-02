/// <reference lib="dom" />
import type { Kept } from '../../src/survival/hall-kept';
import type { HallPlay } from '../../web/arenas/hall/hall-play';
import type { HallRules } from '../../web/arenas/hall/hall-rules';
import type { ArenaPainter, Frame } from '../../web/arenas/arena-painter';
import type { ArenaPainters } from '../../web/arenas/arena-painters';
import type { HallScene } from '../../web/arenas/hall/hall-scene';
import { HallLateSpan } from './hall-late-span';

// What the tool tells the page before it begins: the run that is taken up, and whether a hand plays it.
export interface Late { kept: Kept; hand?: boolean }
// A frame of it: how long since the last; how long its script took, and of that the play, what is made ready to be
// drawn, and the painting of it; and what was there.
export interface Took { gap: number; script: number; play: number; scene: number; paint: number;
  is: Readonly<Record<string, number>> }
// What the page says of itself when it is asked; ticks: how long each tick of the rules took.
export interface Says { took: Took[]; answers: number[]; ticks: number[]; lives: number; tick: number; lit: boolean }
type Does = (...told: unknown[]) => unknown;
type Point = readonly [number, number];
interface Hall { play: HallPlay; rules: HallRules; scene: HallScene; painters: ArenaPainters }

// The hall taken up late in a run, in the page itself (scripts/survival/hall-late.ts): begun there as soon as it can
// be, and again two seconds after it is over. It reads the page as it finds it, and has nothing of its own in it.
// Of how many points of their own colour whoever plays was seen, frame by frame; and the frame with the fewest, drawn.
export interface Seen { points: number[]; worst?: string }

class HallLatePage {
  private readonly took: Took[] = [];
  // How long after it was asked the worker answered, in milliseconds, each time.
  private readonly answers: number[] = [];
  // How long each tick of the rules took the worker itself, which it tells once it is watched (HallLate.watched).
  private readonly ticks: number[] = [];
  private readonly asked: number[] = [];
  private readonly held = new Set<string>();
  private readonly spent = { play: 0, scene: 0, paint: 0 };
  private lives = 0;
  // Of how many points of their own colour whoever plays was seen, frame by frame, once that is asked.
  private own?: Seen;
  private ended = 0;
  private last = 0;
  constructor(private readonly late: Late) { requestAnimationFrame(this.waits.bind(this)); }
  private get hall(): Hall | undefined { return (window as unknown as { kyrieHall?: Hall }).kyrieHall; }
  private waits(): void {
    const { hall } = this;
    if (!hall?.rules.you || document.querySelector('.hall-words')?.hasAttribute('hidden')) {
      requestAnimationFrame(this.waits.bind(this));
      return;
    }
    this.times(hall);
    void this.begins(hall);
  }
  // Every spell of that time is there before it, as it is for whoever came to it by choosing each (HallMaking).
  private async begins(hall: Hall): Promise<void> {
    const { painters: { now }, play: { room: { arena } } } = hall, { canvas: { width, height } } = now;
    await now.ahead?.({ arena, canvas: [width, height], fought: true },
      async () => { await new Promise(done => { setTimeout(done, 4); }); }, () => true);
    this.opens(hall);
    setInterval(this.goes.bind(this), 60);
  }
  private opens({ play }: Hall): void { this.ended = 0; play.opens(`late-${++this.lives}`, this.late.kept); }
  // Each part of a frame is timed where the page calls it; and how long the worker of the rules is in answering.
  private times(hall: Hall): void {
    const { far } = hall.rules as unknown as { far: Worker };
    this.timed(hall.play, 'on', 'play');
    this.timed(hall.scene, 'frame', 'scene');
    this.timed(hall.painters, 'paint', 'paint');
    Object.assign(far, { postMessage: this.asks.bind(this, far.postMessage.bind(far)),
      onmessage: this.answered.bind(this, far.onmessage!.bind(far)) });
    far.postMessage({ watched: true });
    window.requestAnimationFrame = this.framed.bind(this, window.requestAnimationFrame.bind(window));
  }
  private timed(of: object, name: string, as: keyof HallLatePage['spent']): void {
    const all = of as Record<string, Does>;
    all[name] = this.spends.bind(this, all[name]!.bind(of), as) as Does;
  }
  private spends(does: Does, as: keyof HallLatePage['spent'], ...told: unknown[]): unknown {
    const began = performance.now();
    try { return as === 'paint' && this.hall?.painters.now.ahead ? this.span.paints(() => does(...told)) : does(...told); } finally {
      this.spent[as] += performance.now() - began;
      if (as === 'paint' && this.own) { this.counts(this.own, this.points(does, told[0] as Frame)); }
    }
  }
  private counts(own: Seen, many: number): void {
    if (own.points.every(n => n > many)) { own.worst = this.hall!.painters.now.canvas.toDataURL('image/png'); }
    own.points.push(many);
  }
  // How many points about whoever plays are red, and are another colour once the same frame is painted without them:
  // so much of them is to be seen in it. It is painted as it was at the end.
  private points(paints: Does, frame: Frame): number {
    const was = this.about(frame), [{ id }] = frame.who as [Frame['who'][0]];
    paints({ ...frame, who: [], things: frame.things.filter(t => !('draw' in t) || t.id !== id) });
    const now = this.about(frame);
    paints(frame);
    let many = 0;
    for (let i = 0; i < was.length; i += 4) {
      const [r, g, b] = [was[i]!, was[i + 1]!, was[i + 2]!];
      const off = Math.abs(r - now[i]!) + Math.abs(g - now[i + 1]!) + Math.abs(b - now[i + 2]!);
      if (off > 36 && r > 1.4 * g && r > 1.25 * b) { many++; }
    }
    return many;
  }
  private readonly small = Object.assign(document.createElement('canvas'), { width: 160, height: 220 })
    .getContext('2d', { willReadFrequently: true })!;
  // The canvas about them, in its own points, as it has just been painted.
  private about({ who }: Frame): Uint8ClampedArray {
    const { small, hall } = this, [{ put: [x, y], unit }] = who as [Frame['who'][0]];
    small.clearRect(0, 0, 160, 220);
    small.drawImage(hall!.painters.now.canvas, x - 0.6 * unit, y - 1.5 * unit, 1.2 * unit, 1.65 * unit, 0, 0,
      1.2 * unit, 1.65 * unit);
    return small.getImageData(0, 0, 160, 220).data;
  }
  // From now on it is counted; and what has been since this was last asked.
  seen(): Seen { const { own = { points: [] } } = this; this.own = { points: [] }; return own; }
  private asks(posts: (told: object) => void, told: object): void {
    if ('trod' in told) { this.asked.push(performance.now()); }
    posts(told);
  }
  private answered(hears: (e: MessageEvent) => unknown, e: MessageEvent<object>): void {
    if ('tookEach' in e.data) { this.ticks.push(Number(e.data.tookEach)); return; }
    if ('receipts' in e.data && this.asked.length) { this.answers.push(performance.now() - this.asked.shift()!); }
    hears(e);
  }
  private framed(asks: (does: FrameRequestCallback) => number, does: FrameRequestCallback): number {
    return asks(this.drawn.bind(this, does));
  }
  private drawn(does: FrameRequestCallback, now: number): void {
    const { hall, last } = this, began = performance.now();
    Object.assign(this.spent, { play: 0, scene: 0, paint: 0 });
    does(now);
    if (hall) {
      this.took.push({ gap: now - last, script: performance.now() - began, ...this.spent,
        is: HallLatePage.there(hall) });
    }
    this.last = now;
  }
  private static there({ play, play: { walk: { at } } }: Hall): Took['is'] {
    const rats = [...play.rats.all.values()], up = rats.filter(r => r.dead === undefined);
    const gold = [...play.sparks.all.values()];
    return { foes: up.length, seen: up.filter(r => this.near(r.at, at)).length, bodies: rats.length - up.length,
      gold: gold.length, goldSeen: gold.filter(s => this.near(s.at, at)).length, bolts: play.bolts.all.length,
      shots: play.stones.all.size + play.stones.down.length, fire: play.balls.all.length };
  }
  private static near([a, b]: Point, [x, y]: Point): boolean { return Math.abs(a - x) < 15 && Math.abs(b - y) < 10.5; }
  // The hand: round and round, with the signature let go as soon as it is full.
  private goes(): void {
    const { hall, late } = this, play = hall?.play;
    if (!hall || !play) { return; }
    if (play.over) { this.ended ||= performance.now(); }
    if (this.ended && performance.now() - this.ended > 2000) { this.opens(hall); }
    if (!late.hand) { return; }
    if (play.offers) { play.takes(0); }
    if (play.ready >= 1) { this.key('keydown', 'KeyQ'); this.key('keyup', 'KeyQ'); }
    const turn = performance.now() / 900, [c, s] = [Math.cos(turn), Math.sin(turn)];
    const keys = { KeyD: c > 0.38, KeyA: c < -0.38, KeyS: s > 0.38, KeyW: s < -0.38 };
    for (const [code, on] of Object.entries(keys)) {
      if (on === this.held.has(code)) { continue; }
      if (on) { this.held.add(code); } else { this.held.delete(code); }
      this.key(on ? 'keydown' : 'keyup', code);
    }
  }
  private key(what: string, code: string): void {
    document.body.dispatchEvent(new KeyboardEvent(what, { code, key: code.slice(-1).toLowerCase(), bubbles: true }));
  }
  // What the tool asks for: everything taken note of since it last asked; and what each part costs the card.
  says(): Says {
    const { hall } = this;
    return { took: this.took.splice(0), answers: this.answers.splice(0), ticks: this.ticks.splice(0),
      lives: this.lives, tick: hall?.rules.you?.tick ?? 0, lit: !!hall?.painters.now.ahead };
  }
  // How long the card is at each whole frame (HallLateSpan); on: whether that is asked from now on.
  private spanned?: { by: ArenaPainter; span: HallLateSpan };
  private get span(): HallLateSpan {
    const { now } = this.hall!.painters;
    if (this.spanned?.by !== now) {
      this.spanned = { by: now, span: new HallLateSpan(now.canvas.getContext('webgl2')!) };
    }
    return this.spanned.span;
  }
  whole(on: boolean): number[] { return this.hall?.painters.now.ahead ? this.span.says(on) : []; }
  costs(on?: boolean): ReturnType<NonNullable<ArenaPainter['costs']>> {
    const now = this.hall?.painters.now;
    if (on !== undefined) { now?.timed?.(on); }
    return now?.costs?.() ?? [];
  }
}
const { kyrieLate } = window as unknown as { kyrieLate: Late };
Object.assign(window, { kyrieLatePage: new HallLatePage(kyrieLate) });
