import { useEffect, useLayoutEffect, useRef } from 'react';
import { SkyDrift } from './sky-drift';

// The sky drawn up to one sign, as a camera (the owner, 2 December: "zoomed targets are incorrectly positioned,
// sometimes appearing approximately 500 pixels above where they should be ... elements are cut off by the viewport";
// OR-7181). The lens had been one CSS transform, translate · scale · translate, eased by the stylesheet from none: a
// browser eases each of those three apart, so that on the way the sign swung out of the window, hundreds of pixels past
// where it was going (a sign low on the ring 700 px), and came back to it only at the drift's end; interrupted (a row
// changed, the sky let go), it eased from wherever the swing had put it. Now the camera is a scale and an offset, and
// the drift between two cameras is the straight one: every point of the sky moves on a line toward (or away from) the
// one point the two cameras agree on, so the sign goes from where it stands to where it is drawn up, never past it; and
// a drift interrupted begins again from the camera as it stands. Where it is drawn up is measured, not assumed: the
// open sky beside the rows, under the question and above the rail, read from the page as it is (the window's size, the
// page's zoom), at its middle and as large as it allows. This owns only the animation's progress: the page is told when
// the camera has arrived (onArrived), and nothing it does changes what is attended (src/presentation/attention).
export interface Camera { k: number; x: number; y: number }
// Where a sign is drawn up, in the window's pixels: its middle, and its field's size.
export interface Anchor { x: number; y: number; size: number }
// A camera asked for a sign, and where that sign stands drawn up (the drawing's units), which a drift between two signs
// drawn up turns about (SkyLens.wijk).
export interface Want { id: string; camera: Camera; at?: [number, number] }
export class SkyLens {
  static readonly whole: Camera = { k: 1, x: 0, y: 0 };
  // The share of the open sky a sign drawn up takes, and its hit circle's size in fields (Observatory.Figure: r .62).
  static readonly fill = .92;
  static readonly hit = 1.24;
  // The scale past which the sky counts as drawn up, for what of the other signs it shows.
  static readonly near = 1.25;
  // The camera that stands the point s (the sky's units) at the point a (the same units) at a scale k.
  static at(s: readonly [number, number], a: readonly [number, number], k: number): Camera {
    return { k, x: a[0] - k * s[0], y: a[1] - k * s[1] };
  }
  // The camera a share e of the way from c0 to c1, on the straight path: a pan where the scale is the same, else a
  // zoom about the one point both cameras put at the same place, its scale changing by the same ratio each moment.
  static between(c0: Camera, c1: Camera, e: number): Camera {
    if (e <= 0) { return c0; }
    if (e >= 1) { return c1; }
    const rho = c1.k / c0.k;
    if (Math.abs(rho - 1) < 1e-6) { return { k: c0.k, x: c0.x + (c1.x - c0.x) * e, y: c0.y + (c1.y - c0.y) * e }; }
    const qx = (c1.x - rho * c0.x) / (1 - rho), qy = (c1.y - rho * c0.y) / (1 - rho), r = rho ** e;
    return { k: c0.k * r, x: qx * (1 - r) + r * c0.x, y: qy * (1 - r) + r * c0.y };
  }
  // From one sign drawn up to another (both cameras past the wheel's scale), the camera's path drawn back and in again,
  // as a traveller's eye pans a sky (van Wijk and Nuij's smooth zoom and pan, about a: the point where a sign drawn up
  // stands, in the drawing's units). At one scale the straight path had been a pan of the whole sky drawn up, thousands
  // of pixels in its time: the sign going to came from far out of the window and was out of it for three frames in
  // four, the whole sky whipping by (the owner, 3 December: "constellations way off their marks/out of frame ... laggy
  // and jerky"; OR-7361). Drawn back as it goes, both signs are in the window for much of the way; the one going to
  // comes always nearer its place, never past it, and the view's middle goes straight from the one to the other.
  static readonly rho = 1.4;
  static readonly span = 1600;
  static wijk(c0: Camera, c1: Camera, e: number, a: readonly [number, number]): Camera {
    if (e <= 0) { return c0; }
    if (e >= 1) { return c1; }
    const u0 = [(a[0] - c0.x) / c0.k, (a[1] - c0.y) / c0.k], u1 = [(a[0] - c1.x) / c1.k, (a[1] - c1.y) / c1.k];
    const d = Math.hypot(u1[0]! - u0[0]!, u1[1]! - u0[1]!), rho = SkyLens.rho, r2 = rho * rho;
    const w0 = SkyLens.span / c0.k, w1 = SkyLens.span / c1.k;
    if (d < 1e-3) { return SkyLens.between(c0, c1, e); }
    const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d * d) / (2 * w0 * r2 * d);
    const b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d * d) / (2 * w1 * r2 * d);
    const r0 = Math.log(-b0 + Math.sqrt(b0 * b0 + 1)), r1 = Math.log(-b1 + Math.sqrt(b1 * b1 + 1));
    const s = e * (r1 - r0) / rho, f = w0 / r2 * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0));
    const k = SkyLens.span / (w0 * Math.cosh(r0) / Math.cosh(rho * s + r0));
    const u = [u0[0]! + (u1[0]! - u0[0]!) / d * f, u0[1]! + (u1[1]! - u0[1]!) / d * f];
    return { k, x: a[0] - k * u[0]!, y: a[1] - k * u[1]! };
  }
  // The path a drift takes: drawn back and in again between two signs drawn up, else the straight one.
  static path(c0: Camera, c1: Camera, e: number, a?: readonly [number, number]): Camera {
    return a && c0.k > SkyLens.near && c1.k > SkyLens.near ? SkyLens.wijk(c0, c1, e, a) : SkyLens.between(c0, c1, e);
  }
  static css(c: Camera): string { return `matrix(${c.k}, 0, 0, ${c.k}, ${c.x}, ${c.y})`; }
  // The open sky beside the rows, in the window's pixels: from the page's left edge to the column of rows, under the
  // question and above the rail at the foot (and All twelve over it), with a margin all round.
  static open(page: { w: number; h: number; col?: DOMRect; ask?: DOMRect }):
  { l: number; t: number; r: number; b: number } {
    const m = 24, r = (page.col?.left ?? page.w * .5) - m, t = (page.ask?.bottom ?? page.h * .15) + m;
    return { l: m, t, r: Math.max(m + 80, r), b: Math.max(t + 80, page.h - 168) };
  }
  // Where a sign is drawn up on this page now, and the camera that puts it there (the sky's units through the
  // drawing's own transform, so that the page's zoom and the window's size are what they are). cap: the largest a
  // field is drawn, in pixels (the wheel's two thirds).
  static aim(svg: SVGSVGElement, s: readonly [number, number], field: number, cap: number):
  { camera: Camera; anchor: Anchor; at: [number, number] } | undefined {
    const ctm = svg.getScreenCTM();
    if (!ctm || !ctm.a) { return undefined; }
    const page = { w: innerWidth, h: innerHeight, col: SkyLens.rect('.composed-col'), ask: SkyLens.rect('.composed .ask') };
    const o = SkyLens.open(page), room = Math.min(o.r - o.l, o.b - o.t) / SkyLens.hit * SkyLens.fill;
    const size = Math.min(cap * ctm.a, room);
    const anchor = { x: (o.l + o.r) / 2, y: (o.t + o.b) / 2, size };
    const a = new DOMPoint(anchor.x, anchor.y).matrixTransform(ctm.inverse());
    return { camera: SkyLens.at(s, [a.x, a.y], size / (field * ctm.a)), anchor, at: [a.x, a.y] };
  }
  private static rect(selector: string): DOMRect | undefined {
    const r = document.querySelector(selector)?.getBoundingClientRect();
    return r && r.width > 0 ? r : undefined;
  }
  // The camera as it stands, eased to where it is asked, frame by frame on the lens (el), from wherever it stands;
  // at once for one who asks for less motion. Told when it has arrived at a camera asked for a sign (arrived).
  static use(el: { current: SVGGElement | null }, want: Want | undefined, still: boolean,
    arrived: (id: string) => void) {
    const drift = useRef<SkyLens>(undefined);
    drift.current ??= new SkyLens(el);
    const d = drift.current, to = want?.camera ?? SkyLens.whole, key = `${want?.id ?? ''}:${SkyLens.css(to)}`;
    d.told = arrived;
    useEffect(() => d.stop.bind(d), [d]);
    useLayoutEffect(() => { d.go(key, to, still, want); }, [key, still]);
  }
  private now: Camera = SkyLens.whole;
  private frame = 0;
  private key = '';
  private run?: { from: Camera; to: Camera; t0: number; id?: string; at?: readonly [number, number] };
  told: (id: string) => void = SkyLens.none;
  private constructor(private readonly el: { current: SVGGElement | null }) {}
  private static none() { /* told nothing */ }
  stop() { cancelAnimationFrame(this.frame); }
  // A drift begun to a camera, from the camera as it stands (an interrupted drift goes on from where it was).
  go(key: string, to: Camera, still: boolean, want?: Want) {
    if (this.key === key) { return; }
    this.key = key;
    this.stop();
    this.run = { from: this.now, to, t0: performance.now(), ...want ? { id: want.id } : {},
      ...want?.at ? { at: want.at } : {} };
    if (still || SkyLens.css(this.now) === SkyLens.css(to)) { this.done(); return; }
    this.frame = requestAnimationFrame(this.step);
  }
  private readonly step = (t: number) => {
    const run = this.run!, k = Math.min(1, (t - run.t0) / SkyDrift.ms);
    if (k >= 1) { this.done(); return; }
    this.draw(SkyLens.path(run.from, run.to, SkyDrift.at(k), run.at));
    this.frame = requestAnimationFrame(this.step);
  };
  private done() {
    const run = this.run!;
    this.draw(run.to);
    if (run.id) { this.told(run.id); }
  }
  private draw(c: Camera) {
    this.now = c;
    const el = this.el.current;
    if (!el) { return; }
    el.style.transform = SkyLens.css(c);
    // Drawn up past the wheel's own scale, or near it again: what of the other signs is shown (creation.css).
    const sky = el.closest<HTMLElement>('.observatory');
    if (sky && (c.k > SkyLens.near) !== (sky.dataset.drawn !== undefined)) {
      if (c.k > SkyLens.near) { sky.dataset.drawn = ''; } else { delete sky.dataset.drawn; }
    }
  }
}
