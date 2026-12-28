import { EmberField, type Ember } from './ember-field';
import { EmberWay, type FigureStar, type Station, type WayId } from './ember-way';
import { NightSky } from './instrument/night-sky';
import { SkyStand } from './creation/sky-stand';

// The embers drawn (EmberField), on a canvas behind the page: one field for the page's whole life, so that the title,
// how a life begins, the country being drawn and the pages of the choosing, each drawing them anew, carry the same
// sparks on where they were (TO-03). It runs only while a canvas is drawn and the page is seen: put away (another tab,
// the window hidden), it stops, and comes back where it was. One who asks for less motion is shown none of it.
// Cheap by design: a hundred sparks at most, two discs each (one glow, one core) or a streak for a spark thrown up,
// added in light; the canvas at the screen's density up to twice.
export interface Frames { request: (go: (now: number) => void) => number; cancel: (id: number) => void }
export class EmberLoop {
  static readonly field = new EmberField();
  // How the field's sparks move now, where not the fire's (EmberWay): one motion carried on from page to page, as the
  // field is, so that a sky once settled stays settled.
  private static way?: EmberWay;
  // The field given a motion (with a figure, where the motion makes one), or given back to its fire; the same again
  // changes nothing.
  static move(way?: WayId, figure?: readonly FigureStar[]) {
    if (EmberLoop.way?.id === way && !figure) { return; }
    EmberLoop.way = way ? new EmberWay(way, figure) : undefined;
    EmberWay.set(EmberLoop.field, EmberLoop.way);
  }
  // Sparks called to places of the page's own, in the canvas's pixels (EmberWay.gather), or let back to the sky: only
  // where the field has a motion (the fire's sparks are not held anywhere).
  static gather(to: readonly Station[] = []) { EmberLoop.way?.gather(EmberLoop.field, to); }
  // Whether the fire has been let go into the sky's stars.
  static get starred(): boolean { return EmberLoop.way?.id === 'stars'; }
  private static canvas?: HTMLCanvasElement;
  private static frame?: number;
  private static last?: number;
  private static resize?: ResizeObserver;
  static frames: Frames = { request: EmberLoop.request, cancel: EmberLoop.cancel };
  private static request(go: (now: number) => void): number { return requestAnimationFrame(go); }
  private static cancel(id: number) { cancelAnimationFrame(id); }
  // Whether the loop runs now: a canvas drawn, the page seen.
  static get running(): boolean { return EmberLoop.frame !== undefined; }
  static attach(canvas: HTMLCanvasElement): () => void {
    if (EmberLoop.still()) { return EmberLoop.none; }
    EmberLoop.canvas = canvas;
    EmberLoop.resize?.disconnect();
    EmberLoop.resize = new ResizeObserver(() => EmberLoop.fit());
    EmberLoop.resize.observe(canvas);
    EmberLoop.fit();
    if (!EmberLoop.field.t) { EmberLoop.field.warm(); }
    document.addEventListener('visibilitychange', EmberLoop.seen);
    EmberLoop.seen();
    return EmberLoop.detach.bind(null, canvas);
  }
  private static none() { /* nothing was begun */ }
  private static detach(canvas: HTMLCanvasElement) {
    if (EmberLoop.canvas !== canvas) { return; }
    EmberLoop.canvas = undefined;
    EmberLoop.resize?.disconnect(); EmberLoop.resize = undefined;
    document.removeEventListener('visibilitychange', EmberLoop.seen);
    EmberLoop.stop();
  }
  private static still(): boolean {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  // Seen or put away: the loop goes on, or stops where it was.
  static readonly seen = () => {
    if (document.visibilityState === 'hidden' || !EmberLoop.canvas) { EmberLoop.stop(); return; }
    if (EmberLoop.frame !== undefined) { return; }
    EmberLoop.last = undefined;
    EmberLoop.frame = EmberLoop.frames.request(EmberLoop.tick);
  };
  private static stop() {
    if (EmberLoop.frame !== undefined) { EmberLoop.frames.cancel(EmberLoop.frame); }
    EmberLoop.frame = undefined; EmberLoop.last = undefined;
  }
  private static readonly tick = (now: number) => {
    EmberLoop.frame = EmberLoop.frames.request(EmberLoop.tick);
    const dt = EmberLoop.last === undefined ? 0 : (now - EmberLoop.last) / 1000;
    EmberLoop.last = now;
    EmberLoop.field.step(dt);
    if (EmberLoop.starred) { EmberLoop.carry(now); }
    if (EmberLoop.canvas) { EmberLoop.draw(EmberLoop.canvas); }
  };
  // The sparks, stars by then, go with the sky they are of (SkyStand), slid as its own stars are at their depths.
  private static carry(now: number) {
    const { w, h } = EmberLoop.field, { scale } = NightSky.frame(w, h, 1), { pan, t } = SkyStand.at(now, false);
    EmberLoop.way!.carry(EmberLoop.field, depth => NightSky.slide(depth, pan, t) * scale);
  }
  private static fit() {
    const c = EmberLoop.canvas;
    if (!c) { return; }
    const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) { return; }
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    EmberLoop.field.size(w, h);
  }
  static draw(canvas: HTMLCanvasElement) {
    const g = canvas.getContext('2d'), field = EmberLoop.field;
    if (!g || !field.w) { return; }
    // Every heat's light drawn before the first frame, not as a spark first cools to it.
    for (let h = EmberLoop.sprites.length; h < EmberLoop.heats; h++) { EmberLoop.sprite(h / (EmberLoop.heats - 1)); }
    const k = canvas.width / field.w;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, field.w, field.h);
    g.globalCompositeOperation = 'lighter';
    for (const e of field.embers) { EmberLoop.ember(g, e, field.light(e)); }
    g.globalCompositeOperation = 'source-over';
  }
  private static ember(g: CanvasRenderingContext2D, e: Ember, light: number) {
    if (light < 0.01) { return; }
    const size = EmberField.radius(e);
    g.globalAlpha = Math.min(light, 1);
    if (e.spark) {
      const [r, gr, b] = EmberField.colour(e.heat);
      g.strokeStyle = `rgb(${r},${gr},${b})`; g.lineWidth = size * 1.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(e.x - (e.x - e.px) * 4, e.y - (e.y - e.py) * 4); g.lineTo(e.x, e.y); g.stroke();
    } else {
      // A core and its soft glow in one (EmberLoop.sprite), the glow wider the nearer.
      const s = size * (e.z > 0.35 ? 4.2 : 2.2);
      g.drawImage(EmberLoop.sprite(e.heat), e.x - s, e.y - s, s * 2, s * 2);
    }
    g.globalAlpha = 1;
  }
  // A spark's light drawn once for each of a few heats: its core, and a glow falling away from it.
  private static readonly sprites: HTMLCanvasElement[] = [];
  static readonly heats = 8;
  private static sprite(heat: number): HTMLCanvasElement {
    const at = Math.round(Math.min(Math.max(heat, 0), 1) * (EmberLoop.heats - 1));
    return EmberLoop.sprites[at] ??= EmberLoop.drawn(at / (EmberLoop.heats - 1));
  }
  private static drawn(heat: number): HTMLCanvasElement {
    const c = document.createElement('canvas'), n = 32, g = c.getContext('2d')!, [r, gr, b] = EmberField.colour(heat);
    c.width = c.height = n;
    const light = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    for (const [at, a] of EmberLoop.falloff) { light.addColorStop(at, `rgba(${r},${gr},${b},${a})`); }
    g.fillStyle = light; g.fillRect(0, 0, n, n);
    return c;
  }
  private static readonly falloff: [number, number][] = [[0, 1], [0.14, 0.9], [0.24, 0.42], [0.5, 0.12], [1, 0]];
}
