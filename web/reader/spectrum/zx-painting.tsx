import { useEffect, useRef, useState } from 'react';
import { ZxFilter } from './zx-filter';

// A painting in the Spectrum's colours and resolution (ZxFilter), on a canvas: the painting cover-cropped to 256×192
// (a likeness about its focus), filtered once and kept (by the painting and its focus: what is drawn does not depend on
// the size it is shown at), and shown letterboxed in its box, scaled up by whole device pixels with no smoothing
// (image-rendering: pixelated). How long each filtering took is kept, for the spec and the report (timings).
export interface ZxTiming { src: string; ms: number; filter: number }
export class ZxPainting {
  private static readonly cache = new Map<string, Promise<HTMLCanvasElement | undefined>>();
  static readonly timings: ZxTiming[] = [];
  static View({ src, focus }: { src: string; focus?: number }) {
    const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [scale, rescale] = useState(0);
    const [drawn, draw] = useState<string>();
    useEffect(() => {
      const el = box.current;
      if (!el) { return; }
      const measure = () => rescale(ZxPainting.scale(el.clientWidth, el.clientHeight));
      measure();
      const watch = new ResizeObserver(measure);
      watch.observe(el);
      return () => watch.disconnect();
    }, []);
    useEffect(() => {
      let live = true;
      void ZxPainting.filtered(src, focus).then(made => {
        const to = canvas.current?.getContext('2d');
        if (!live || !made || !to) { return; }
        to.drawImage(made, 0, 0);
        draw(src);
      });
      return () => { live = false; };
    }, [src, focus]);
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, size = scale / dpr;
    return <div className="zx-picture" ref={box} data-region="painting">
      <canvas ref={canvas} className="zx-canvas" width={ZxFilter.width} height={ZxFilter.height}
        data-painting={src} data-drawn={drawn === src || undefined} aria-hidden="true"
        style={scale ? { width: `${ZxFilter.width * size}px`, height: `${ZxFilter.height * size}px` } : undefined} />
    </div>;
  }
  // The whole number of device pixels each of the Spectrum's is shown at, the most that fits the box (at least one).
  static scale(width: number, height: number): number {
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    return Math.max(1, Math.floor(Math.min(width * dpr / ZxFilter.width, height * dpr / ZxFilter.height)));
  }
  // The painting filtered, made once for each painting and focus; none where it cannot be had.
  static filtered(src: string, focus?: number): Promise<HTMLCanvasElement | undefined> {
    const key = `${src}@${focus ?? 50}`;
    let made = ZxPainting.cache.get(key);
    if (!made) { made = ZxPainting.make(src, focus); ZxPainting.cache.set(key, made); }
    return made;
  }
  private static async make(src: string, focus = 50): Promise<HTMLCanvasElement | undefined> {
    const img = new Image();
    img.src = src;
    try { await img.decode(); } catch { return undefined; }
    const started = performance.now(), { width, height } = ZxFilter, out = document.createElement('canvas');
    out.width = width; out.height = height;
    const ctx = out.getContext('2d', { willReadFrequently: true });
    if (!ctx) { return undefined; }
    // Cover: the painting scaled to fill 256×192, cropped about the middle across and its focus down.
    const k = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const w = width / k, h = height / k, sx = (img.naturalWidth - w) / 2, sy = (img.naturalHeight - h) * focus / 100;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, w, h, 0, 0, width, height);
    // A page opened from a file reads no painting's pixels (the browser counts every file another origin): the
    // painting stands unfiltered at the Spectrum's size, its pixels shown as large.
    let data: ImageData;
    try { data = ctx.getImageData(0, 0, width, height); } catch { return out; }
    const filtering = performance.now();
    data.data.set(ZxFilter.rgba(ZxFilter.screen(data.data)));
    const filter = performance.now() - filtering;
    ctx.putImageData(data, 0, 0);
    ZxPainting.timings.push({ src, ms: performance.now() - started, filter });
    return out;
  }
}
