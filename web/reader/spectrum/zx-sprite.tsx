import { useEffect, useRef, useState } from 'react';

// A foe drawn at the Spectrum's scale (the owner, 29 November: "Combat needs to show the creature somehow, but not sure
// we can make that aesthetically pleasing at that scale"; OR-3052): the creature's own painting, the engine's
// (CreaturePortraits: its kind's plate from the natural-history bestiary, a figure on its parchment, carried as the
// foe's face), cut to a silhouette of four character cells by four and a half (OR-3301: four by three had cropped
// them), two colours and no more: the figure in the ink, the parchment the paper, as a Spectrum game's sprite was.
// Chosen by looking at a sheet of silhouettes of six plates at three sizes
// (doc/history/design/spectrum-colour-2026-11-29.md (archived: docs-archive-2026-12-28)):
// at four cells by three each still read as its creature
// (rat, zombie, ghoul, bat, owlbear, wolf), where the filtered painting at that size is a smudge of clashing cells and
// a glyph by kind would need a glyph authored for every kind. The parchment is told from the figure by its colour: the
// middle of the plate's edge pixels, every pixel far enough from it the figure's. Lit (aimed at) it is drawn in
// inverse, as its row; struck, inverse for a moment (the engine's struck, the client's drawing of it).
// The same two colours draw a calling's figure on creation's rows (the owner, 29 November: "Our icons don't show on the
// pick class page"; OR-3055): its cell of the figures' sheet (FigureMark: light on dark), two character cells square,
// each pixel the figure's where the cell's mean is light enough (by: 'light'), as the design system's icon is at half
// its cell.
// cut: the part of the image to draw (its left, top, width and height; else its middle, covered); by: how the figure
// is told from its ground (the parchment's colour, or the sheet's light).
export interface ZxCut { x: number; y: number; w: number; h: number }
export class ZxSprite {
  // A foe's sprite, four character cells by four and a half (OR-3301: half again the three it was, so that a standing
  // creature is not cut off at the head and the feet).
  static readonly width = 32;
  static readonly height = 36;
  // How far from the parchment a pixel is the figure's (RGB distance, 0 to 441).
  static readonly apart = 60;
  private static readonly masks = new Map<string, Promise<Uint8Array | undefined>>();
  static View({ src, inverse, down, cut, size, by = 'parchment', className = 'zx-sprite' }: { src: string;
    inverse: boolean; down?: boolean; cut?: ZxCut; size?: [number, number]; by?: 'parchment' | 'light';
    className?: string }) {
    const canvas = useRef<HTMLCanvasElement>(null), [mask, set] = useState<Uint8Array>();
    const [width, height] = size ?? [ZxSprite.width, ZxSprite.height], key = `${src}#${cut ? Object.values(cut).join() : ''}@${width}x${height}:${by}`;
    useEffect(() => {
      let live = true;
      void ZxSprite.mask(key, { src, width, height, by, ...cut ? { cut } : {} }).then(m => { if (live) { set(m); } });
      return () => { live = false; };
    }, [key]);
    useEffect(() => {
      const to = canvas.current?.getContext('2d');
      if (!to || !mask) { return; }
      const ink = down ? [0x9A, 0x9A, 0x9A] : [0xD7, 0xD7, 0xD7], paper = [0, 0, 0];
      const [fg, bg] = inverse ? [paper, ink] : [ink, paper], out = to.createImageData(width, height);
      if (mask.length !== width * height) { return; }
      for (let i = 0; i < mask.length; i++) {
        const c = mask[i] ? fg : bg;
        out.data[i * 4] = c[0]!; out.data[i * 4 + 1] = c[1]!; out.data[i * 4 + 2] = c[2]!; out.data[i * 4 + 3] = 255;
      }
      to.putImageData(out, 0, 0);
    }, [mask, inverse, down]);
    return <canvas ref={canvas} className={className} width={width} height={height} aria-hidden="true"
      data-sprite={src} data-drawn={mask ? true : undefined} data-inverse={inverse || undefined} />;
  }
  // The two colours of a picture, made once for each.
  static mask(key: string, at: { src: string; width: number; height: number; by: 'parchment' | 'light'; cut?: ZxCut }):
    Promise<Uint8Array | undefined> {
    let made = ZxSprite.masks.get(key);
    if (!made) { made = ZxSprite.made(at); ZxSprite.masks.set(key, made); }
    return made;
  }
  private static async made(at: { src: string; width: number; height: number; by: 'parchment' | 'light'; cut?: ZxCut }):
    Promise<Uint8Array | undefined> {
    const img = new Image();
    img.src = at.src;
    try { await img.decode(); } catch { return undefined; }
    const { width, height } = at, ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!ctx) { return undefined; }
    ctx.canvas.width = width; ctx.canvas.height = height;
    // Covered: the cut, else the plate's middle band, as wide as it is, cut to the sprite's shape.
    const k = Math.max(width / img.naturalWidth, height / img.naturalHeight), w = width / k, h = height / k;
    const cut = at.cut ?? { x: (img.naturalWidth - w) / 2, y: (img.naturalHeight - h) / 2, w, h };
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, cut.x, cut.y, cut.w, cut.h, 0, 0, width, height);
    try {
      const data = ctx.getImageData(0, 0, width, height).data;
      return at.by === 'light' ? ZxSprite.lit(data, width * height) : ZxSprite.silhouette(data, width, height);
    } catch { return undefined; }
  }
  // Each pixel lit enough the figure's (a sheet of figures, light on dark, its mean at the size drawn).
  static readonly light = 80;
  static lit(rgba: Uint8ClampedArray | Uint8Array, n: number): Uint8Array {
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      out[i] = 0.299 * rgba[i * 4]! + 0.587 * rgba[i * 4 + 1]! + 0.114 * rgba[i * 4 + 2]! > ZxSprite.light ? 1 : 0;
    }
    return out;
  }
  // Pure, for a spec: each pixel the figure's (1) or the parchment's (0), the parchment the middle of the edge's colours.
  static silhouette(rgba: Uint8ClampedArray | Uint8Array, width: number, height: number): Uint8Array {
    const edge: number[][] = [];
    for (let x = 0; x < width; x++) { edge.push(ZxSprite.at(rgba, x, 0, width), ZxSprite.at(rgba, x, height - 1, width)); }
    for (let y = 1; y < height - 1; y++) { edge.push(ZxSprite.at(rgba, 0, y, width), ZxSprite.at(rgba, width - 1, y, width)); }
    const mid = [0, 1, 2].map(c => edge.map(p => p[c]!).sort((a, b) => a - b)[edge.length >> 1]!);
    const out = new Uint8Array(width * height);
    for (let i = 0; i < out.length; i++) {
      const d = Math.hypot(rgba[i * 4]! - mid[0]!, rgba[i * 4 + 1]! - mid[1]!, rgba[i * 4 + 2]! - mid[2]!);
      out[i] = d > ZxSprite.apart ? 1 : 0;
    }
    return out;
  }
  private static at(rgba: Uint8ClampedArray | Uint8Array, x: number, y: number, width: number): number[] {
    const i = (y * width + x) * 4;
    return [rgba[i]!, rgba[i + 1]!, rgba[i + 2]!];
  }
}
