// The Spectrum's paintings in black and white (the owner, 1 December: "we do need to fall back to a simpler rendering
// strategy for paintings; … they could be just rendered in black and white, with all coloring coming from environment
// or effects"): a painting already cover-cropped to a screen of whole 8×8 cells (the frame asks a screen as large as
// the page, at the Spectrum's density: the owner, 29 November, "make the image take up the entire background") drawn
// as one ink on one paper, every pixel the one or the other. Its light alone is read: each pixel's luminance, the
// painting stretched to its own 1st and 99th percentile (a dark painting's darks still black, a pale one's lights
// still white) and its darks a little lifted, then diffused to the two by Atkinson's error diffusion (an eighth of a
// pixel's error to each of six neighbours, a quarter of it let go), which keeps the darks black and the lights clean
// where an ordered dither had laid a grid over both (judged on a sheet of paintings, warm, cool and dark, 1 December).
// The ink is white and the paper black until the moment colours them (ZxColour.dress: the light, the weather, the
// land, a fight). Pure, on typed arrays, so that the browser runs it on a canvas's pixels and a spec on a known image;
// its working rows kept between screens of one width.
// (It replaced a filter that quantised each cell's hues to the Spectrum's fifteen colours, its pair chosen by search
// and the painting's own colours kept for each cell: the fragile, costly part.)
export interface ZxCell { ink: number; paper: number; bright: boolean }
export interface ZxScreen {
  // Each pixel's colour, 0 to 7 (black, blue, red, magenta, green, cyan, yellow, white), row by row; and each cell's
  // attributes, a row of cells at a time; and the screen's size in pixels.
  pixels: Uint8Array; cells: ZxCell[]; width: number; height: number;
  // Each cell's ink and paper as colours (six bytes a cell: the ink's red, green and blue, then the paper's): where it
  // is, a pixel is drawn in its cell's ink or paper colour, not the palette's. The moment's (ZxColour.dress, the
  // palette's own colours) and the weather's on them (ZxTone: the night's moonlight, the fog), never the painting's.
  tone?: Uint8Array;
}
// lift: the stretch and the lifted darks (else the luminance as it comes); width and height: the screen's, whole cells
// (the Spectrum's 256×192 if not given); ink and bright: the ink's colour (white if not given) and whether BRIGHT.
export interface ZxOptions { lift?: boolean; width?: number; height?: number; ink?: number; bright?: boolean }
export class ZxFilter {
  static readonly width = 256;
  static readonly height = 192;
  static readonly cell = 8;
  // The Spectrum's colours by their attribute bits (blue 1, red 2, green 4), at the normal level and BRIGHT.
  static readonly normal = 215;
  static readonly bright = 255;
  static readonly names = ['black', 'blue', 'red', 'magenta', 'green', 'cyan', 'yellow', 'white'] as const;
  static rgb(colour: number, bright: boolean): [number, number, number] {
    const v = bright ? ZxFilter.bright : ZxFilter.normal;
    return [colour & 2 ? v : 0, colour & 4 ? v : 0, colour & 1 ? v : 0];
  }
  // The darks lifted (a gamma under one), so that a painting's shadows keep a little of their detail.
  static readonly gamma = 0.85;
  // The screen from its pixels of RGBA (a canvas's data, or a spec's). A pixel left clear (alpha 0: the screen a
  // likeness does not reach, ZxPainting.crop) is paper, and left out of the stretch.
  static screen(rgba: Uint8ClampedArray | Uint8Array, options: ZxOptions = {}): ZxScreen {
    const width = options.width ?? ZxFilter.width, height = options.height ?? ZxFilter.height, n = width * height;
    if (width % 8 || height % 8 || rgba.length < n * 4) { throw new Error(`the filter wants ${width}×${height} pixels, whole cells`); }
    const ink = options.ink ?? 7, bright = options.bright ?? true, paper = 0;
    const level = options.lift === false ? ZxFilter.identity : ZxFilter.stretched(rgba, n);
    const pixels = new Uint8Array(n), err = ZxFilter.rows(width), w = width + 4;
    for (let y = 0; y < height; y++) {
      // Three rows of each pixel's error (two to spare at either side), this one and the two under it, turned round a
      // row at a time; each pixel's whole error added to six, an eighth of it read.
      const r0 = (y % 3) * w, r1 = ((y + 1) % 3) * w, r2 = ((y + 2) % 3) * w;
      err.fill(0, r2, r2 + w);
      for (let x = 0, i = y * width; x < width; x++, i++) {
        const o = i * 4;
        if (rgba[o + 3] === 0) { pixels[i] = paper; continue; }
        const v = level[(rgba[o]! * 77 + rgba[o + 1]! * 150 + rgba[o + 2]! * 29) >> 8]! + (err[r0 + x + 2]! >> 3);
        const lit = v > 127, e = lit ? v - 255 : v;
        pixels[i] = lit ? ink : paper;
        err[r0 + x + 3] = err[r0 + x + 3]! + e; err[r0 + x + 4] = err[r0 + x + 4]! + e;
        err[r1 + x + 1] = err[r1 + x + 1]! + e; err[r1 + x + 2] = err[r1 + x + 2]! + e;
        err[r1 + x + 3] = err[r1 + x + 3]! + e; err[r2 + x + 2] = err[r2 + x + 2]! + e;
      }
    }
    const cells: ZxCell[] = Array.from({ length: n / 64 }, () => ({ ink, paper, bright }));
    return { pixels, cells, width, height };
  }
  // The luminance's table: each value 0 to 255 stretched to the painting's own 1st and 99th percentile and its darks
  // lifted (read from its own pixels, none left clear).
  private static readonly hist = new Uint32Array(256);
  private static readonly level = new Uint8Array(256);
  static readonly identity = Uint8Array.from({ length: 256 }, (_, v) => v);
  private static stretched(rgba: Uint8ClampedArray | Uint8Array, n: number): Uint8Array {
    const hist = ZxFilter.hist.fill(0), level = ZxFilter.level;
    let seen = 0;
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      if (rgba[o + 3] === 0) { continue; }
      seen++; hist[(rgba[o]! * 77 + rgba[o + 1]! * 150 + rgba[o + 2]! * 29) >> 8]!++;
    }
    const tail = Math.max(1, seen) * 0.01;
    let lo = 0, hi = 255;
    for (let v = 0, acc = 0; v < 256; v++) { acc += hist[v]!; if (acc >= tail) { lo = v; break; } }
    for (let v = 255, acc = 0; v >= 0; v--) { acc += hist[v]!; if (acc >= tail) { hi = v; break; } }
    const span = Math.max(1, hi - lo);
    for (let v = 0; v < 256; v++) {
      level[v] = Math.round(255 * Math.pow(Math.min(1, Math.max(0, (v - lo) / span)), ZxFilter.gamma));
    }
    return level;
  }
  // The rows of error, kept for screens of one width.
  private static err = new Int16Array(0);
  private static rows(width: number): Int16Array {
    if (ZxFilter.err.length !== 3 * (width + 4)) { ZxFilter.err = new Int16Array(3 * (width + 4)); }
    return ZxFilter.err.fill(0);
  }
  // The screen as RGBA, to put on a canvas: each pixel its cell's own colour where the screen keeps one (tone), else
  // the palette's.
  static rgba(screen: ZxScreen, out = new Uint8ClampedArray(screen.width * screen.height * 4)): Uint8ClampedArray {
    if (screen.tone) { return ZxFilter.toneRgba(screen, screen.tone, out); }
    const { width, pixels, cells } = screen, row = width >> 3;
    for (let i = 0, y = 0; y < screen.height; y++) {
      for (let x = 0; x < width; x++, i++) {
        const v = cells[(y >> 3) * row + (x >> 3)]!.bright ? ZxFilter.bright : ZxFilter.normal;
        const c = pixels[i]!, o = i * 4;
        out[o] = c & 2 ? v : 0; out[o + 1] = c & 4 ? v : 0; out[o + 2] = c & 1 ? v : 0; out[o + 3] = 255;
      }
    }
    return out;
  }
  private static toneRgba(screen: ZxScreen, tone: Uint8Array, out: Uint8ClampedArray): Uint8ClampedArray {
    const { width, pixels, cells } = screen, row = width >> 3;
    for (let i = 0, y = 0; y < screen.height; y++) {
      for (let x = 0; x < width; x++, i++) {
        const k = (y >> 3) * row + (x >> 3), t = k * 6 + (pixels[i] === cells[k]!.ink ? 0 : 3), o = i * 4;
        out[o] = tone[t]!; out[o + 1] = tone[t + 1]!; out[o + 2] = tone[t + 2]!; out[o + 3] = 255;
      }
    }
    return out;
  }
}
