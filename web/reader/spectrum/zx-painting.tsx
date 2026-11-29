import { useEffect, useRef, useState } from 'react';
import { ZxFilter, type ZxScreen } from './zx-filter';
import type { ZxGrid } from './zx-grid';
import { ZxSky, type ZxAirAsked } from './zx-sky';
import { ZxWeather } from './zx-weather';
import { ZxUnread } from './zx-unread';

// A painting in the Spectrum's colours and resolution (ZxFilter), filling the screen behind its boxes of words (the
// owner, 29 November: "make the image take up the entire background"): cover-cropped to the grid's whole cells, about
// its middle across and its focus down (a likeness's face), filtered once for each painting, focus and grid and kept
// (the last few), and drawn on the screen's one canvas, scaled up by whole device pixels with no smoothing
// (image-rendering: pixelated). One working canvas is reused for every filtering. How long each took is kept, for the
// spec and the report (timings). The moment's air (ZxSky: the weather, the night) is drawn on the filtered screen's
// own cells, tick by tick where it moves (ZxWeather), once where it is still.
export interface ZxTiming { src: string; ms: number; filter: number }
// What is kept of a painting: its filtered pixels and the screen they were drawn from, or where they could not be
// read, the painting itself at the size.
export type ZxMade = { data: ImageData; screen: ZxScreen } | HTMLCanvasElement;
export class ZxPainting {
  private static readonly cache = new Map<string, Promise<ZxMade | undefined>>();
  static readonly kept = 12;
  static readonly timings: ZxTiming[] = [];
  private static work?: CanvasRenderingContext2D | null;
  private static warmed = false;
  static View({ src, focus, grid, air, kind }: { src: string; focus?: number; grid: ZxGrid; air?: ZxAirAsked;
    kind?: string }) {
    const canvas = useRef<HTMLCanvasElement>(null), [drawn, draw] = useState<string>();
    const width = grid.cols * 8, height = grid.rows * 8, asked = air ? JSON.stringify(air) : '';
    useEffect(() => {
      let live = true, stop = () => undefined as void;
      void ZxPainting.filtered(src, { focus, width, height }).then(made => {
        const to = canvas.current?.getContext('2d');
        if (!live || !made || !to) { return; }
        if (made instanceof HTMLCanvasElement) { to.drawImage(made, 0, 0); }
        else if (!air) { to.putImageData(made.data, 0, 0); }
        else { stop = ZxPainting.weather(to, made, { air, kind: kind ?? 'scene' }); }
        draw(`${src}@${width}x${height}`);
      });
      return () => { live = false; stop(); };
    }, [src, focus, width, height, asked]);
    return <canvas ref={canvas} className="zx-canvas" width={width} height={height} data-region="painting"
      data-painting={src} data-drawn={drawn === `${src}@${width}x${height}` || undefined}
      data-air={air ? ZxPainting.said(air) : undefined} aria-hidden="true" />;
  }
  // What the painting is asked to show of the air, for automation: the levels, by name.
  static said(air: ZxAirAsked): string {
    return Object.entries(air.levels).filter(([, v]) => v > 0).map(([k, v]) => `${k}:${+v.toFixed(2)}`).join(' ') || 'none';
  }
  // The air drawn on a painting: a tick at a time (25 a second) while anything of it moves or eases, once where it is
  // still (reduced motion, or the air come to rest with nothing falling); the loop let go when the screen goes.
  private static weather(to: CanvasRenderingContext2D, made: { data: ImageData; screen: ZxScreen },
    at: { air: ZxAirAsked; kind: string }): () => void {
    const out = new ImageData(made.data.width, made.data.height), still = ZxSky.still();
    let work: ZxScreen | undefined, frame = 0, last = -1;
    const paint = (now: number) => {
      const tick = still ? 0 : Math.floor(now / (1000 / ZxWeather.rate));
      if (tick !== last) {
        last = tick;
        const started = performance.now(), shown = ZxSky.drawn(ZxSky.ease(at.air, now, still), { kind: at.kind, sky: at.air.sky });
        if (!ZxWeather.drawn(shown)) { to.putImageData(made.data, 0, 0); }
        else {
          work = ZxWeather.draw(made.screen, shown, tick, work);
          ZxFilter.rgba(work, out.data); to.putImageData(out, 0, 0);
        }
        ZxSky.timed(performance.now() - started);
        const moving = shown.rain > 0 || shown.snow > 0 || shown.fog > 0;
        if (still || (!moving && ZxSky.settled(at.air))) { return; }
      }
      frame = requestAnimationFrame(paint);
    };
    paint(performance.now());
    return () => cancelAnimationFrame(frame);
  }
  // The filter compiled by the browser before the first painting is asked, in its idle time (ZxFilter.warm).
  static warm() {
    if (ZxPainting.warmed || typeof window === 'undefined') { return; }
    ZxPainting.warmed = true;
    const idle = (window as { requestIdleCallback?: (f: () => void) => number }).requestIdleCallback;
    if (idle) { idle(() => ZxFilter.warm()); } else { setTimeout(() => ZxFilter.warm(), 50); }
  }
  // The painting filtered, made once for each painting, focus and size; none where it cannot be had.
  static filtered(src: string, at: { focus?: number; width: number; height: number }): Promise<ZxMade | undefined> {
    const key = `${src}@${at.focus ?? 50}@${at.width}x${at.height}`;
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
  private static async make(src: string, at: { focus?: number; width: number; height: number }):
    Promise<ZxMade | undefined> {
    const img = new Image();
    img.src = src;
    try { await img.decode(); } catch { return undefined; }
    const started = performance.now(), { width, height } = at, focus = at.focus ?? 50, ctx = ZxPainting.context(width, height);
    if (!ctx) { return undefined; }
    // Cover: the painting scaled to fill the screen, cropped about the middle across and its focus down.
    const k = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const w = width / k, h = height / k, sx = (img.naturalWidth - w) / 2, sy = (img.naturalHeight - h) * focus / 100;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, w, h, 0, 0, width, height);
    // A page opened from a file reads no painting's pixels (the browser counts every file another origin, OR-2417):
    // the painting drawn in the Spectrum's colours by what a canvas does unread (ZxUnread), at the screen's size.
    let data: ImageData;
    try { data = ctx.getImageData(0, 0, width, height); } catch { return ZxPainting.unread(ctx, width, height); }
    const filtering = performance.now();
    const screen = ZxFilter.screen(data.data, { width, height });
    ZxFilter.rgba(screen, data.data);
    const filter = performance.now() - filtering;
    ZxPainting.timings.push({ src, ms: performance.now() - started, filter });
    return { data, screen };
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
