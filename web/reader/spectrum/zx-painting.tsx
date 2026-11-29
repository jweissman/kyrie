import { useEffect, useRef, useState } from 'react';
import { ZxFilter } from './zx-filter';
import type { ZxGrid } from './zx-grid';

// A painting in the Spectrum's colours and resolution (ZxFilter), filling the screen behind its boxes of words (the
// owner, 29 November: "make the image take up the entire background"): cover-cropped to the grid's whole cells, about
// its middle across and its focus down (a likeness's face), filtered once for each painting, focus and grid and kept
// (the last few), and drawn on the screen's one canvas, scaled up by whole device pixels with no smoothing
// (image-rendering: pixelated). One working canvas is reused for every filtering. How long each took is kept, for the
// spec and the report (timings).
export interface ZxTiming { src: string; ms: number; filter: number }
// What is kept of a painting: its filtered pixels, or where they could not be read, the painting itself at the size.
export type ZxMade = ImageData | HTMLCanvasElement;
export class ZxPainting {
  private static readonly cache = new Map<string, Promise<ZxMade | undefined>>();
  static readonly kept = 12;
  static readonly timings: ZxTiming[] = [];
  private static work?: CanvasRenderingContext2D | null;
  private static warmed = false;
  static View({ src, focus, grid }: { src: string; focus?: number; grid: ZxGrid }) {
    const canvas = useRef<HTMLCanvasElement>(null), [drawn, draw] = useState<string>();
    const width = grid.cols * 8, height = grid.rows * 8;
    useEffect(() => {
      let live = true;
      void ZxPainting.filtered(src, { focus, width, height }).then(made => {
        const to = canvas.current?.getContext('2d');
        if (!live || !made || !to) { return; }
        if (made instanceof ImageData) { to.putImageData(made, 0, 0); } else { to.drawImage(made, 0, 0); }
        draw(`${src}@${width}x${height}`);
      });
      return () => { live = false; };
    }, [src, focus, width, height]);
    return <canvas ref={canvas} className="zx-canvas" width={width} height={height} data-region="painting"
      data-painting={src} data-drawn={drawn === `${src}@${width}x${height}` || undefined} aria-hidden="true" />;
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
    // the painting stands unfiltered at the screen's size, its pixels shown as large.
    let data: ImageData;
    try { data = ctx.getImageData(0, 0, width, height); } catch { return ZxPainting.unread(ctx, width, height); }
    const filtering = performance.now();
    ZxFilter.rgba(ZxFilter.screen(data.data, { width, height }), data.data);
    const filter = performance.now() - filtering;
    ZxPainting.timings.push({ src, ms: performance.now() - started, filter });
    return data;
  }
  // A tainted canvas: its pixels cannot be read back, so the painting is kept as drawn, on a canvas of its own.
  private static unread(ctx: CanvasRenderingContext2D, width: number, height: number): HTMLCanvasElement {
    const out = document.createElement('canvas');
    out.width = width; out.height = height;
    out.getContext('2d')?.drawImage(ctx.canvas, 0, 0);
    ctx.canvas.width = 0;
    ZxPainting.work = undefined;
    return out;
  }
}
