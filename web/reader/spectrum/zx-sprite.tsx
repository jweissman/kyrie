import { useEffect, useRef, useState } from 'react';
import { ZxFilter } from './zx-filter';
import { FigureMark } from '../../../src/presentation/figure-mark';

// A picture drawn in the Spectrum's one ink. A foe is a small figure told by its outline (DR-631; the owner, 30 December:
// "I think I preferred spectrum combat when the enemies were tiny and mostly just silhouettes, not trying to draw the huge
// painted creatures"): the creature's own painting, the engine's (CreaturePortraits: its kind's plate), its parchment
// left black and the figure on it filled (by: 'parchment'); a sitter already cut from their ground, whole at that size, is lit where
// they are lighter than the middle of themselves (by: 'sitter': filled, each had been the same head and shoulders). It is drawn whole, however wide or tall, its feet at its box's foot
// (OR-3301: heads and feet had been cut off). A person's portrait has no parchment: all of it is diffused as the paintings
// are (ZxFilter), held at their face (by: 'portrait'). Struck, it is drawn in inverse.
// The same two colours draw a calling's figure on creation's rows (the owner, 29 November: "Our icons don't show on
// the pick class page"; OR-3055), and a foe's who has one: its cell of the figures' sheet (FigureMark: light on dark),
// each pixel the figure's where the cell's mean is light enough (by: 'light'), as the design system's icon is at half its
// cell. cut: the part of the image to draw (its left, top, width and height); at: where a portrait's face sits, as
// fractions. One of the owner's sitters in the company is a figure already cut from its ground (DR-487; by: 'figure'):
// the cut's height fills the box, its middle at the box's, and all round it is left clear, so that one stands before
// another.
export type ZxBy = 'parchment' | 'portrait' | 'light' | 'figure' | 'sitter';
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
  // Where a figure's cell stands in its sheet.
  static cell({ at, w = FigureMark.cell, h = FigureMark.cell }: { at: number; w?: number; h?: number }): ZxCut {
    return { x: 0, y: h * at, w, h };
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
      const plate = by === 'parchment' || by === 'sitter' ? ZxSprite.plate(img, by) : undefined;
      const to = plate ? ZxSprite.stood(plate.figure, box, { width, height }) : ZxSprite.covered(box, asked);
      if (by === 'portrait') { return ZxSprite.diffused(size => ZxSprite.drawn(img, to, size), asked); }
      const data = ZxSprite.drawn(img, to, { width, height }, by === 'light' ? asked.cut : undefined);
      if (by === 'light') { return ZxSprite.lit(data, width * height); }
      if (by === 'sitter') { return ZxSprite.shaded(data, width * height); }
      if (plate) { return ZxSprite.filled(data, plate.ground, { width, height }); }
      return ZxFilter.screen(data, { width, height }).pixels.map((p, i) => data[i * 4 + 3]! < 128 ? ZxSprite.clear : p);
    } catch { return undefined; }
  }
  // A picture diffused as the paintings are, at a sprite's size: the filter works in whole characters of eight pixels, and a
  // foe is four of them and a half high, so that what is drawn is as many as hold it, and as much of that kept as it has.
  static diffused(drawn: (size: { width: number; height: number }) => Uint8ClampedArray, { width, height }: { width: number; height: number }): Uint8Array {
    const whole = { width, height: Math.ceil(height / 8) * 8 };
    return ZxFilter.screen(drawn(whole), whole).pixels.slice(0, width * height);
  }
  // An image's pixels drawn with its top left at x and y, k times its size, clear where it does not reach; of a sheet,
  // those of the cut alone, and none of the cells beside it.
  private static drawn(img: HTMLImageElement, { x, y, k }: { x: number; y: number; k: number },
    { width, height }: { width: number; height: number }, cut?: ZxCut): Uint8ClampedArray {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = 'high';
    if (cut) { ctx.beginPath(); ctx.rect(x + cut.x * k, y + cut.y * k, cut.w * k, cut.h * k); ctx.clip(); }
    ctx.drawImage(img, x, y, img.naturalWidth * k, img.naturalHeight * k);
    return ctx.getImageData(0, 0, width, height).data;
  }
  // The plate looked at small: its parchment's colour, none of a figure already cut from its ground, and where its figure
  // stands on it, as fractions.
  static readonly look = 96;
  private static plate(img: HTMLImageElement, by: ZxBy): { ground?: number[]; figure: ZxCut } {
    const n = ZxSprite.look, k = n / Math.max(img.naturalWidth, img.naturalHeight);
    const size = { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) };
    const data = ZxSprite.drawn(img, { x: 0, y: 0, k }, size), ground = by === 'sitter' ? undefined : ZxSprite.ground(data, size);
    return { ...ground ? { ground } : {}, figure: ZxSprite.bounds(ZxSprite.filled(data, ground, size), size) };
  }
  // A figure filled in the ink, its ground the paper: told by the parchment's colour, else by what is cut away.
  private static filled(rgba: Uint8ClampedArray, ground: readonly number[] | undefined, size: { width: number; height: number }): Uint8Array {
    return ground ? ZxSprite.silhouette(rgba, ground, size)
      : Uint8Array.from({ length: size.width * size.height }, (_, i) => rgba[i * 4 + 3]! < 128 ? 0 : 1);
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
    // A sheet's cell whole, its feet at the foot.
    if (by === 'light' && cut) { const k = Math.min(width / cut.w, height / cut.h); return { k, x: (width - cut.w * k) / 2 - cut.x * k, y: height - (cut.y + cut.h) * k }; }
    const w = cut?.w ?? box.width, h = cut?.h ?? box.height, k = Math.max(width / w, height / h);
    const held = (to: number, size: number, share: number) => Math.min(0, Math.max(to - size * k, to / 2 - share * size * k));
    return cut ? { k, x: -cut.x * k, y: -cut.y * k } : { k, x: held(width, w, at[0]), y: held(height, h, at[1]) };
  }
  // A figure already cut from its ground in two tones, parted at the light so much of it is darker than: a dark robe
  // and a pale one are both told so, which one light for all would have lost. Pure, for a spec.
  static readonly dark = 0.4;
  static shaded(rgba: Uint8ClampedArray | Uint8Array, n: number): Uint8Array {
    const of = (i: number) => 0.299 * rgba[i * 4]! + 0.587 * rgba[i * 4 + 1]! + 0.114 * rgba[i * 4 + 2]!;
    const own = Array.from({ length: n }, (_, i) => i).filter(i => rgba[i * 4 + 3]! >= 128);
    const middle = own.map(of).sort((a, b) => a - b)[Math.floor(own.length * ZxSprite.dark)] ?? 0, out = new Uint8Array(n);
    for (const i of own) { out[i] = of(i) >= middle ? 1 : 0; }
    return out;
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
  private static at(rgba: Uint8ClampedArray | Uint8Array, x: number, y: number, width: number): number[] {
    const i = (y * width + x) * 4;
    return [rgba[i]!, rgba[i + 1]!, rgba[i + 2]!];
  }
}
