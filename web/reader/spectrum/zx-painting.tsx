import { useEffect, useRef, useState } from 'react';
import { ZxFilter, type ZxScreen } from './zx-filter';
import type { ZxGrid, ZxRect } from './zx-grid';
import type { Face } from '../../../src/ports/presentation-resources';
import { ZxSky, type ZxAirAsked } from './zx-sky';
import { ZxWeather } from './zx-weather';
import { ZxUnread } from './zx-unread';
import { ZxColour } from './zx-colour';
import { ZxTransits, type ZxMotion, type ZxTransit } from './zx-transit';

// A painting in the Spectrum's colours and resolution (ZxFilter), filling the screen behind its boxes of words (the
// owner, 29 November: "make the image take up the entire background"): cover-cropped to the grid's whole cells, about
// its middle across and its focus down (a likeness's face), filtered once for each painting, focus and grid and kept
// (the last few), and drawn on the screen's one canvas, scaled up by whole device pixels with no smoothing
// (image-rendering: pixelated). One working canvas is reused for every filtering. How long each took is kept, for the
// spec and the report (timings). The moment's air (ZxSky: the weather, the night) is drawn on the filtered screen's
// own cells, tick by tick where it moves (ZxWeather), once where it is still.
export interface ZxTiming { src: string; ms: number; filter: number }
// A likeness held at its face: where the face sits in the painting (across and down, fractions of its width and height)
// and where on the screen it is to stand (x and y, fractions of the screen's).
// clear: the cells its boxes leave to the painting (left, top, width, height, fractions of the screen's).
export interface ZxSitter { across: number; down: number; x: number; y: number; clear: [number, number, number, number] }
// Where a painting is drawn on its screen (its left, top, width and height, in the screen's pixels: a place's covering
// it, a likeness's its clear cells), and where a likeness's face came to stand (fractions of the screen).
export interface ZxDrawn { dx: number; dy: number; dw: number; dh: number; face?: [number, number] }
// What is kept of a painting: its filtered pixels and the screen they were drawn from, or where they could not be
// read, the painting itself at the size.
// face: where a likeness's face came to stand on the screen (fractions of its width and height), for automation.
export type ZxMade = { data: ImageData; screen: ZxScreen; face?: [number, number] } | HTMLCanvasElement;
export class ZxPainting {
  private static readonly cache = new Map<string, Promise<ZxMade | undefined>>();
  static readonly kept = 12;
  static readonly timings: ZxTiming[] = [];
  private static work?: CanvasRenderingContext2D | null;
  private static warmed = false;
  static View({ src, focus, grid, air, kind, sitter, tint, shaken, motion }: { src: string; focus?: number; grid: ZxGrid;
    air?: ZxAirAsked; kind?: string; sitter?: ZxSitter; tint?: number[]; shaken?: [number, number]; motion?: ZxMotion }) {
    const canvas = useRef<HTMLCanvasElement>(null), [drawn, draw] = useState<string>(), [face, place] = useState<string>();
    const width = grid.cols * 8, height = grid.rows * 8, asked = air ? JSON.stringify(air) : '';
    const held = sitter ? `${sitter.across}:${sitter.down}:${sitter.clear.join()}` : '', tinted = tint?.join('') ?? '';
    useEffect(() => {
      let live = true, stop = () => undefined as void;
      void ZxPainting.filtered(src, { focus, width, height, ...sitter ? { sitter } : {} }).then(made => {
        const to = canvas.current?.getContext('2d');
        if (!live || !made || !to) { return; }
        const base = made instanceof HTMLCanvasElement ? made : ZxPainting.tinted(made, tint);
        if (base instanceof HTMLCanvasElement) { to.drawImage(base, 0, 0); }
        else if (!air) { to.putImageData(base.data, 0, 0); }
        else {
          const transit = ZxPainting.transit(air, kind ?? 'scene', motion ?? 'swept');
          const before = transit && tint && ZxTransits.darkens(transit) && !(made instanceof HTMLCanvasElement)
            ? made.screen : undefined;
          stop = ZxPainting.weather(to, base, { air, kind: kind ?? 'scene', ...transit ? { transit } : {},
            ...before ? { before } : {} });
        }
        draw(`${src}@${width}x${height}`);
        place(made instanceof HTMLCanvasElement || !made.face ? undefined : made.face.map(v => v.toFixed(3)).join(','));
      });
      return () => { live = false; stop(); };
    }, [src, focus, width, height, asked, held, tinted]);
    return <canvas ref={canvas} className="zx-canvas" width={width}
      {...shaken ? { style: { transform: `translate(${shaken[0]}px, ${shaken[1]}px)` }, 'data-shaken': true } : {}} height={height} data-region="painting"
      data-painting={src} data-drawn={drawn === `${src}@${width}x${height}` || undefined}
      data-air={air ? ZxPainting.said(air) : undefined} data-sitter={held || undefined} data-face={face} data-tint={tinted || undefined}
      aria-hidden="true" />;
  }
  // A likeness as a screen's picture: held at its face (the engine's: Portrait's focus and across), in the cells its
  // boxes leave (the owner, 29 November: "Portraits definitely need to be centered more in the visible space we have").
  static sitter(src: string, at: { focus: number; across?: number }): { src: string; focus: number; across: number;
    sitter: true } {
    return { src, focus: at.focus, across: at.across ?? 50, sitter: true };
  }
  // A face of the company's (CompanyPortraits: where its face sits, as fractions), the same way.
  static faced(face: Face): { src: string; focus: number; across: number; sitter: true } {
    const at = face.at ?? [0.5, 0.3];
    return { src: face.medium, focus: Math.round(at[1] * 100), across: Math.round(at[0] * 100), sitter: true };
  }
  // Where a likeness's face is held: the middle of the cells left clear, as fractions of the screen; and those cells.
  static held(p: { focus?: number; across?: number }, clear: ZxRect, grid: ZxGrid): ZxSitter {
    const f = (n: number, of: number) => Math.round(n / of * 1000) / 1000;
    return { across: (p.across ?? 50) / 100, down: (p.focus ?? 30) / 100, x: f(clear.left + clear.width / 2, grid.cols),
      y: f(clear.top + clear.height / 2, grid.rows),
      clear: [clear.left / grid.cols, clear.top / grid.rows, clear.width / grid.cols, clear.height / grid.rows] };
  }
  // The most a likeness is enlarged past covering its clear cells to hold its face in their middle: past it, the face
  // stands as near there as the painting reaches.
  static readonly zoom = 2;
  // Where a painting is drawn on the screen (ZxDrawn). A place's painting covers the screen, about its middle across
  // and its focus down. A likeness covers the cells its boxes leave (sitter.clear), enlarged as far as it needs (no
  // more than zoom) for its face to stand in their middle, and never short of their edges; past them it reaches as far
  // as it reaches, the rest of the screen the Spectrum's black (under the box, or beside it over the box's top).
  static crop(img: { width: number; height: number }, screen: { width: number; height: number; focus: number;
    sitter?: ZxSitter }): ZxDrawn {
    const { width, height, sitter } = screen;
    if (!sitter) {
      const k = Math.max(width / img.width, height / img.height), w = img.width * k, h = img.height * k;
      return { dx: (width - w) / 2, dy: (height - h) * screen.focus / 100, dw: w, dh: h };
    }
    const [cl, ct, cw, ch] = sitter.clear.map((v, i) => v * (i % 2 ? height : width)) as [number, number, number, number];
    const X = sitter.x * width, Y = sitter.y * height, a = Math.max(0.01, Math.min(0.99, sitter.across));
    const d = Math.max(0.01, Math.min(0.99, sitter.down)), cover = Math.max(cw / img.width, ch / img.height);
    const need = Math.max((X - cl) / (a * img.width), (cl + cw - X) / ((1 - a) * img.width),
      (Y - ct) / (d * img.height), (ct + ch - Y) / ((1 - d) * img.height));
    const k = Math.min(cover * ZxPainting.zoom, Math.max(cover, need)), w = img.width * k, h = img.height * k;
    // Short of the zoom's reach, the painting kept over every clear cell: its face as near the middle as that allows.
    const dx = Math.min(cl, Math.max(cl + cw - w, X - a * w)), dy = Math.min(ct, Math.max(ct + ch - h, Y - d * h));
    return { dx, dy, dw: w, dh: h, face: [(dx + a * w) / width, (dy + d * h) / height] };
  }
  // A filtered painting in the moment's colour (ZxColour): its cells and pixels by the table, drawn afresh (the kept
  // one never changed); as it is where there is no table.
  static tinted(made: { data: ImageData; screen: ZxScreen }, tint?: number[]): { data: ImageData; screen: ZxScreen } {
    if (!tint) { return made; }
    const screen = ZxColour.tint(made.screen, tint), data = new ImageData(made.data.width, made.data.height);
    ZxFilter.rgba(screen, data.data);
    return { data, screen };
  }
  // What the painting is asked to show of the air, for automation: the levels, by name.
  static said(air: ZxAirAsked): string {
    return Object.entries(air.levels).filter(([, v]) => v > 0).map(([k, v]) => `${k}:${+v.toFixed(2)}`).join(' ') || 'none';
  }
  // The change of the moment the place's painting is drawn after (ZxTransits), where it is one drawn: a place's
  // paintings alone (a likeness keeps the last place's moment), none under reduced motion.
  static transit(air: ZxAirAsked, kind: string, motion: ZxMotion): ZxTransit | undefined {
    if (!ZxSky.weathered.has(kind) || ZxSky.still()) { return undefined; }
    return ZxTransits.seen({ sky: air.sky, light: air.light ?? 'day', levels: air.levels }, motion, performance.now());
  }
  // The air drawn on a painting: a tick at a time (25 a second) while anything of it moves or eases, once where it is
  // still (reduced motion, or the air come to rest with nothing falling); the loop let go when the screen goes.
  private static weather(to: CanvasRenderingContext2D, made: { data: ImageData; screen: ZxScreen },
    at: { air: ZxAirAsked; kind: string; transit?: ZxTransit; before?: ZxScreen }): () => void {
    const out = new ImageData(made.data.width, made.data.height), still = ZxSky.still();
    let work: ZxScreen | undefined, old: ZxScreen | undefined, frame = 0, last = -1, passing = !!at.transit;
    const paint = (now: number) => {
      const tick = still ? 0 : Math.floor(now / (1000 / ZxWeather.rate)), t = at.transit;
      const p = t && passing ? ZxTransits.part(t, now) : 1;
      if (tick !== last || p < 1) {
        last = tick;
        const started = performance.now(), levels = ZxPainting.levels(at.air, t, { p, now, still });
        if (p >= 1) { passing = false; }
        const shown = ZxSky.drawn(levels, { kind: at.kind, sky: at.air.sky });
        if (!ZxWeather.drawn(shown) && p >= 1) { to.putImageData(made.data, 0, 0); }
        else {
          work = ZxWeather.draw(made.screen, shown, tick, work);
          if (t && p < 1) {
            old = at.before ? ZxWeather.draw(at.before, shown, tick, old) : undefined;
            ZxTransits.apply(work, t, p, old);
          }
          ZxFilter.rgba(work, out.data); to.putImageData(out, 0, 0);
        }
        ZxSky.timed(performance.now() - started);
        const moving = shown.rain > 0 || shown.snow > 0 || shown.fog > 0;
        if (still || (p >= 1 && !moving && ZxSky.settled(at.air))) { return; }
      }
      frame = requestAnimationFrame(paint);
    };
    paint(performance.now());
    return () => cancelAnimationFrame(frame);
  }
  // The levels the painting is drawn at: while a transit passes, the new moment's at once where it lightens (the old
  // dark standing ahead of its front, ZxTransits.extra) and the old moment's where it darkens (the new dark drawn
  // behind its front); once it has passed, the new moment's at once; else eased as ever (ZxSky.ease).
  static levels(air: ZxAirAsked, t: ZxTransit | undefined, at: { p: number; now: number; still: boolean }) {
    if (!t) { return ZxSky.ease(air, at.now, at.still); }
    if (at.p >= 1) { return ZxSky.ease(air, at.now, true); }
    ZxSky.shown = ZxTransits.darkens(t) ? t.from : t.to;
    return ZxSky.shown;
  }
  // The filter compiled by the browser before the first painting is asked, in its idle time (ZxFilter.warm).
  static warm() {
    if (ZxPainting.warmed || typeof window === 'undefined') { return; }
    ZxPainting.warmed = true;
    const idle = (window as { requestIdleCallback?: (f: () => void) => number }).requestIdleCallback;
    if (idle) { idle(() => ZxFilter.warm()); } else { setTimeout(() => ZxFilter.warm(), 50); }
  }
  // The painting filtered, made once for each painting, focus and size; none where it cannot be had.
  static filtered(src: string, at: { focus?: number; width: number; height: number; sitter?: ZxSitter }):
    Promise<ZxMade | undefined> {
    const s = at.sitter, key = `${src}@${at.focus ?? 50}@${at.width}x${at.height}${s ? `@${s.across},${s.down}>${s.clear.join()}` : ''}`;
    let made = ZxPainting.cache.get(key);
    if (!made) {
      made = ZxPainting.make(src, at);
      ZxPainting.cache.set(key, made);
      for (const old of [...ZxPainting.cache.keys()].slice(0, -ZxPainting.kept)) { ZxPainting.cache.delete(old); }
    }
    return made;
  }
  private static context(width: number, height: number): CanvasRenderingContext2D | undefined {
    if (ZxPainting.work === undefined) {
      ZxPainting.work = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    }
    const ctx = ZxPainting.work ?? undefined;
    if (ctx && (ctx.canvas.width !== width || ctx.canvas.height !== height)) { ctx.canvas.width = width; ctx.canvas.height = height; }
    return ctx;
  }
  private static async make(src: string, at: { focus?: number; width: number; height: number; sitter?: ZxSitter }):
    Promise<ZxMade | undefined> {
    const img = new Image();
    img.src = src;
    try { await img.decode(); } catch { return undefined; }
    const started = performance.now(), { width, height } = at, focus = at.focus ?? 50, ctx = ZxPainting.context(width, height);
    if (!ctx) { return undefined; }
    // Cover: the painting scaled to fill the screen, cropped about the middle across and its focus down, or a likeness
    // its clear cells, about its face; clear (black, and left out of the filter's balance) where a likeness does not
    // reach.
    const drawn = ZxPainting.crop({ width: img.naturalWidth, height: img.naturalHeight },
      { width, height, focus, ...at.sitter ? { sitter: at.sitter } : {} });
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, drawn.dx, drawn.dy, drawn.dw, drawn.dh);
    // A page opened from a file reads no painting's pixels (the browser counts every file another origin, OR-2417):
    // the painting drawn in the Spectrum's colours by what a canvas does unread (ZxUnread), at the screen's size.
    let data: ImageData;
    try { data = ctx.getImageData(0, 0, width, height); } catch { return ZxPainting.unread(ctx, width, height); }
    const filtering = performance.now();
    const screen = ZxFilter.screen(data.data, { width, height, ...at.sitter ? { saturation: ZxFilter.likeness } : {} });
    ZxFilter.rgba(screen, data.data);
    const filter = performance.now() - filtering;
    ZxPainting.timings.push({ src, ms: performance.now() - started, filter });
    return { data, screen, ...drawn.face ? { face: drawn.face } : {} };
  }
  // A tainted canvas: its pixels cannot be read back, so the painting is drawn in the Spectrum's colours on a canvas of
  // its own (ZxUnread), and the working canvas, tainted for good, let go.
  private static unread(ctx: CanvasRenderingContext2D, width: number, height: number): HTMLCanvasElement {
    const drawn = ZxUnread.draw(ctx.canvas, width, height), out = drawn ?? document.createElement('canvas');
    if (!drawn) { out.width = width; out.height = height; out.getContext('2d')?.drawImage(ctx.canvas, 0, 0); }
    ctx.canvas.width = 0;
    ZxPainting.work = undefined;
    return out;
  }
}
