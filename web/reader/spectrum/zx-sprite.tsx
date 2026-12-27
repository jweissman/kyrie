import { useEffect, useRef, useState } from 'react';
import { ZxFilter } from './zx-filter';

// A foe drawn as the Spectrum's games drew one (the owner, 29 November: "Combat needs to show the creature somehow,
// but not sure we can make that aesthetically pleasing at that scale"; OR-3052): the creature's own painting, the
// engine's (CreaturePortraits: its kind's plate, a figure on its parchment, carried as the foe's face), lit out of
// the dark. The parchment goes black, and the figure is drawn in the one ink by its own light and shade, diffused as
// the paintings are (ZxFilter), at the pixel of the face, half the painting's. It is drawn whole, however wide or
// tall, standing at its box's foot (OR-3301: heads and feet had been cut off), and as large as its card allows
// (ZxStand). At 32 pixels by 36 it had been a silhouette, and three of a kind three blots (OR-12542). A person's
// portrait has no parchment: all of it is diffused, held at their face. Struck or aimed at, it is drawn in inverse.
// The same two colours draw a calling's figure on creation's rows (the owner, 29 November: "Our icons don't show on
// the pick class page"; OR-3055): its cell of the figures' sheet (FigureMark: light on dark), two character cells
// square, each pixel the figure's where the cell's mean is light enough (by: 'light'), as the design system's icon is
// at half its cell. cut: the part of the image to draw (its left, top, width and height); by: how the figure is told
// from its ground (the parchment's colour, none for a portrait, or the sheet's light); at: where a portrait's face
// sits, as fractions. One of the owner's sitters is a figure already cut from its ground (DR-487): the cut's height
// fills the box, its middle at the box's, and all round it is left clear, so that one stands before another.
export type ZxBy = 'parchment' | 'portrait' | 'light' | 'figure';
interface ZxAsked { src: string; width: number; height: number; by: ZxBy; cut?: ZxCut; at?: [number, number] }
export interface ZxCut { x: number; y: number; w: number; h: number }
export class ZxSprite {
  // How many pixels of it a cell of the screen is across: the face's own, two of them to a pixel of the painting's.
  static readonly fine = 16;
  // How far from the parchment a pixel joined to the plate's edge is the figure's, and any pixel at all (RGB
  // distance, 0 to 441): a robe may be pale, and what shows between two legs is ground.
  static readonly apart = 60;
  static readonly flat = 34;
  // A pixel of a mask that is neither ink nor paper.
  static readonly clear = 2;
  private static readonly masks = new Map<string, Promise<Uint8Array | undefined>>();
  static View({ src, inverse, down, cut, size, by = 'parchment', at, className = 'zx-sprite' }: { src: string;
    inverse: boolean; down?: boolean; cut?: ZxCut; size: [number, number]; by?: ZxBy; at?: [number, number];
    className?: string }) {
    const canvas = useRef<HTMLCanvasElement>(null), [mask, set] = useState<Uint8Array>();
    const [width, height] = size, key = `${src}#${cut ? Object.values(cut).join() : ''}@${width}x${height}:${by}`;
    useEffect(() => {
      let live = true;
      void ZxSprite.mask(key, { src, width, height, by, ...cut ? { cut } : {}, ...at ? { at } : {} }).then(m => { if (live) { set(m); } });
      return () => { live = false; };
    }, [key]);
    useEffect(() => {
      const to = canvas.current?.getContext('2d');
      if (!to || !mask) { return; }
      const ink = down ? [0x9A, 0x9A, 0x9A] : [0xD7, 0xD7, 0xD7], paper = [0, 0, 0];
      const [fg, bg] = inverse ? [paper, ink] : [ink, paper], out = to.createImageData(width, height);
      if (mask.length !== width * height) { return; }
      for (let i = 0; i < mask.length; i++) {
        if (mask[i] === ZxSprite.clear) { continue; }
        const c = mask[i] ? fg : bg;
        out.data[i * 4] = c[0]!; out.data[i * 4 + 1] = c[1]!; out.data[i * 4 + 2] = c[2]!; out.data[i * 4 + 3] = 255;
      }
      to.putImageData(out, 0, 0);
    }, [mask, inverse, down]);
    return <canvas ref={canvas} className={className} width={width} height={height} aria-hidden="true"
      data-sprite={src} data-drawn={mask ? true : undefined} data-inverse={inverse || undefined} />;
  }
  // The two colours of a picture, made once for each.
  static mask(key: string, at: ZxAsked): Promise<Uint8Array | undefined> {
    let made = ZxSprite.masks.get(key);
    if (!made) { made = ZxSprite.made(at); ZxSprite.masks.set(key, made); }
    return made;
  }
  private static async made(asked: ZxAsked): Promise<Uint8Array | undefined> {
    const img = new Image();
    img.src = asked.src;
    try { await img.decode(); } catch { return undefined; }
    const { width, height, by } = asked, box = { width: img.naturalWidth, height: img.naturalHeight };
    try {
      const plate = by === 'parchment' ? ZxSprite.plate(img) : undefined;
      const to = plate ? ZxSprite.stood(plate.figure, box, { width, height }) : ZxSprite.covered(box, asked);
      const data = ZxSprite.drawn(img, to, { width, height });
      if (by === 'light') { return ZxSprite.lit(data, width * height); }
      const { pixels } = ZxFilter.screen(plate ? ZxSprite.cleared(data, plate.ground, { width, height }) : data, { width, height });
      return by === 'figure' ? pixels.map((p, i) => data[i * 4 + 3]! < 128 ? ZxSprite.clear : p) : pixels;
    } catch { return undefined; }
  }
  // An image's pixels drawn with its top left at x and y, k times its size, clear where it does not reach.
  private static drawn(img: HTMLImageElement, { x, y, k }: { x: number; y: number; k: number },
    { width, height }: { width: number; height: number }): Uint8ClampedArray {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x, y, img.naturalWidth * k, img.naturalHeight * k);
    return ctx.getImageData(0, 0, width, height).data;
  }
  // The plate looked at small: its parchment's colour, and where its figure stands on it, as fractions.
  static readonly look = 96;
  private static plate(img: HTMLImageElement): { ground: number[]; figure: ZxCut } {
    const n = ZxSprite.look, k = n / Math.max(img.naturalWidth, img.naturalHeight);
    const size = { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) };
    const data = ZxSprite.drawn(img, { x: 0, y: 0, k }, size), ground = ZxSprite.ground(data, size);
    return { ground, figure: ZxSprite.bounds(ZxSprite.silhouette(data, ground, size), size) };
  }
  // Where a figure's plate is drawn so that all of it is seen, as large as it can be, its feet at the foot.
  static stood(figure: ZxCut, box: { width: number; height: number }, to: { width: number; height: number }):
    { x: number; y: number; k: number } {
    const w = figure.w * box.width, h = figure.h * box.height, k = Math.min(to.width / w, to.height / h);
    return { k, x: (to.width - w * k) / 2 - figure.x * box.width * k, y: to.height - (figure.y + figure.h) * box.height * k };
  }
  // A picture covering its box: the cut, else the whole of it, held at its face where it has one, else its middle.
  private static covered(box: { width: number; height: number }, { width, height, by, cut, at = [.5, .5] }: ZxAsked):
    { x: number; y: number; k: number } {
    if (by === 'figure' && cut) { const k = height / cut.h; return { k, x: width / 2 - (cut.x + cut.w / 2) * k, y: -cut.y * k }; }
    const w = cut?.w ?? box.width, h = cut?.h ?? box.height, k = Math.max(width / w, height / h);
    const held = (to: number, size: number, share: number) => Math.min(0, Math.max(to - size * k, to / 2 - share * size * k));
    return cut ? { k, x: -cut.x * k, y: -cut.y * k } : { k, x: held(width, w, at[0]), y: held(height, h, at[1]) };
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
  // Pure, for a spec, all under: the parchment's colour, the middle of the plate's edge.
  static ground(rgba: Uint8ClampedArray | Uint8Array, { width, height }: { width: number; height: number }): number[] {
    const edge: number[][] = [];
    for (let x = 0; x < width; x++) { edge.push(ZxSprite.at(rgba, x, 0, width), ZxSprite.at(rgba, x, height - 1, width)); }
    for (let y = 1; y < height - 1; y++) { edge.push(ZxSprite.at(rgba, 0, y, width), ZxSprite.at(rgba, width - 1, y, width)); }
    return [0, 1, 2].map(c => edge.map(p => p[c]!).sort((a, b) => a - b)[edge.length >> 1]!);
  }
  // Each pixel the figure's (1) or its ground's (0): ground where it is the parchment's own colour or where the plate
  // was not drawn, and where it is near that colour and joined to the edge by others that are.
  static silhouette(rgba: Uint8ClampedArray | Uint8Array, ground: readonly number[],
    { width, height }: { width: number; height: number }): Uint8Array {
    const n = width * height, out = new Uint8Array(n).fill(1), from: number[] = [];
    const off = (i: number) => rgba[i * 4 + 3] === 0 ? 0
      : Math.hypot(rgba[i * 4]! - ground[0]!, rgba[i * 4 + 1]! - ground[1]!, rgba[i * 4 + 2]! - ground[2]!);
    for (let x = 0; x < width; x++) { from.push(x, n - 1 - x); }
    for (let y = 0; y < height; y++) { from.push(y * width, (y + 1) * width - 1); }
    for (let i = from.pop(); i !== undefined; i = from.pop()) {
      if (!out[i] || off(i) > ZxSprite.apart) { continue; }
      out[i] = 0;
      if (i % width) { from.push(i - 1); }
      if ((i + 1) % width) { from.push(i + 1); }
      if (i >= width) { from.push(i - width); }
      if (i < n - width) { from.push(i + width); }
    }
    for (let i = 0; i < n; i++) { if (off(i) < ZxSprite.flat) { out[i] = 0; } }
    return out;
  }
  // The box a figure stands in, as fractions of its plate: its outermost pixels but for a stray one (a rank or a file
  // of fewer than two); the whole plate where there is no figure on it.
  static bounds(mask: Uint8Array, { width, height }: { width: number; height: number }): ZxCut {
    const across = new Uint16Array(width), down = new Uint16Array(height);
    for (let i = 0; i < mask.length; i++) { if (mask[i]) { across[i % width]!++; down[Math.floor(i / width)]!++; } }
    const [l, r, t, b] = [across.findIndex(v => v > 1), across.findLastIndex(v => v > 1), down.findIndex(v => v > 1),
      down.findLastIndex(v => v > 1)];
    return l < 0 || t < 0 ? { x: 0, y: 0, w: 1, h: 1 }
      : { x: l / width, y: t / height, w: (r + 1 - l) / width, h: (b + 1 - t) / height };
  }
  // The plate's pixels with its ground let clear, for the filter to leave black.
  static cleared(rgba: Uint8ClampedArray, ground: readonly number[], size: { width: number; height: number }): Uint8ClampedArray {
    const mask = ZxSprite.silhouette(rgba, ground, size), out = rgba.slice();
    for (let i = 0; i < mask.length; i++) { if (!mask[i]) { out[i * 4 + 3] = 0; } }
    return out;
  }
  private static at(rgba: Uint8ClampedArray | Uint8Array, x: number, y: number, width: number): number[] {
    const i = (y * width + x) * 4;
    return [rgba[i]!, rgba[i + 1]!, rgba[i + 2]!];
  }
}
