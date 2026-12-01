// The Spectrum's painting filter (the owner, 28 and 29 November; doc/design/direction-2026-11-28-spectrum.md): a
// painting already cover-cropped to a screen of whole 8×8 cells (the Spectrum's 256×192 by default; the frame asks a
// screen as large as the page, at the Spectrum's density, so that the painting fills the page: the owner, 29 November,
// "make the image take up the entire background"), quantized to its fifteen colours (eight, at two brightnesses, black
// once), each 8×8 cell given its two (an ink and a paper, both of one brightness, the two that fit it best) and every
// pixel of the cell drawn as one or the other: the attribute clash, which is the look. Pure, on typed arrays, so that
// the browser runs it on a canvas's pixels and a spec runs it on a known image.
// What the lead's spike found (zx.py, 29 November), and what was judged here on a sheet of twelve paintings, warm, cool
// and dark (scratch spectrum-tune; the contact sheet's paintings page):
// - a 2×2 ordered dither between the cell's two colours reads far better than the nearer of them (flat lost most
//   mid-tones to black): the default;
// - a warm painting collapsed to red, yellow and black. A pre-pass undoes the cast first: each channel stretched to its
//   own 1st and 99th percentile (a grey-world balance), then saturation raised, contrast a little, the darks lifted.
//   The sea and the night sky then reach blue and cyan, the woods green;
// - a cell's pair is the one whose line from paper to ink passes nearest its pixels (what the dither can mix), not the
//   pair whose nearer colour is nearest: the greys of stone and plaster keep their detail as black and white mixed.
// Its time (OR-2419): every pixel's channels are whole numbers, so each one's weighted distance to a colour's channel
// is read from a table made once (the palette's distances), never worked out; the pre-pass is three tables and one
// curve; and the working arrays are kept between screens of one size, so a screen allocates only what it returns.
export interface ZxCell { ink: number; paper: number; bright: boolean }
export interface ZxScreen {
  // Each pixel's colour, 0 to 7 (black, blue, red, magenta, green, cyan, yellow, white), row by row; and each cell's
  // attributes, a row of cells at a time; and the screen's size in pixels.
  pixels: Uint8Array; cells: ZxCell[]; width: number; height: number;
  // The painting's own colours (the owner, 1 December: 24-bit colour allowed for the paintings and the weather alone,
  // the dress's first exception, spectrum.css): each cell's ink and paper as the painting has them (six bytes a cell:
  // the ink's red, green and blue, then the paper's), the mean of the pixels drawn in each, softly lifted and held to
  // five bits a channel. Where it is, a pixel is drawn in its cell's own ink or paper colour, not the palette's; the
  // structure (two colours a cell, the dither) is the machine's still.
  tone?: Uint8Array;
}
// dither: the 2×2 ordered dither (else each pixel the nearer); lift: the pre-pass (else the pixels as they come);
// width and height: the screen's, whole cells (the Spectrum's 256×192 if not given).
// tone: the painting's own colours kept for each cell's ink and paper (ZxScreen.tone).
export interface ZxOptions { dither?: boolean; lift?: boolean; width?: number; height?: number; tone?: boolean }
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
  // The 2×2 Bayer thresholds, by where a pixel stands in its square.
  static readonly bayer = [0.125, 0.625, 0.875, 0.375];
  static readonly saturation = 2.5;
  // The most a channel is stretched (the lead's spike, 29 November: a dark warm painting's thin blue, stretched to its
  // own percentiles, had come up a full blue and drowned the hierophant and the sphinx in it).
  static readonly gain = 2;
  // A cell darker than this (its mean, weighted, 0 to 255) prefers black paper: any other paper's error counts this
  // much more, so the dark of a dark painting stays black.
  static readonly dark = 56;
  static readonly darker = 1.75;
  private static penalty = 1;
  static readonly contrast = 1.12;
  static readonly gamma = 0.8;
  // A perceptual-ish weighting of a colour's difference: green counts most (the spike's).
  static readonly weights = [2, 4, 3] as const;
  // Each pair's squared length (paper to ink, weighted), by level, paper and ink.
  private static readonly spans = ZxFilter.lengths();
  // The palette's distances: for a level (normal, BRIGHT), a channel (red, green, blue) and whether the colour has it,
  // the weighted squared distance of each value 0 to 255 to it; and whether a value is nearer having it than not.
  private static readonly far = ZxFilter.distancesTable();
  private static readonly half = ZxFilter.halves();
  private static readonly curve = ZxFilter.curved();
  // The screen from its pixels of RGBA (a canvas's data, or a spec's).
  static screen(rgba: Uint8ClampedArray | Uint8Array, options: ZxOptions = {}): ZxScreen {
    const width = options.width ?? ZxFilter.width, height = options.height ?? ZxFilter.height, n = width * height;
    if (width % 8 || height % 8 || rgba.length < n * 4) { throw new Error(`the filter wants ${width}×${height} pixels, whole cells`); }
    const px = ZxFilter.work(n), soft = options.tone ? ZxFilter.softWork(n) : undefined;
    if (options.lift === false) { ZxFilter.plain(rgba, n, px); } else { ZxFilter.lifted(rgba, n, px, soft); }
    if (soft && options.lift === false) { soft.set(px); }
    const pixels = new Uint8Array(n), cells: ZxCell[] = new Array<ZxCell>(n / 64), near = ZxFilter.near;
    const bayer = options.dither === false ? ZxFilter.flat : ZxFilter.bayer;
    const tone = soft ? new Uint8Array(n / 64 * 6) : undefined;
    for (let cy = 0, k = 0; cy < height; cy += 8) {
      for (let cx = 0; cx < width; cx += 8, k++) {
        const at = cy * width + cx, chosen = ZxFilter.pair(near, ZxFilter.distances(px, at, width, near));
        cells[k] = { ink: chosen & 7, paper: (chosen >> 3) & 7, bright: chosen > 63 };
        ZxFilter.draw(px, at, { width, chosen, bayer }, pixels);
        if (tone && soft) { ZxFilter.toned(soft, pixels, { at, width, k, cell: cells[k]! }, tone); }
      }
    }
    return { pixels, cells, width, height, ...tone ? { tone } : {} };
  }
  // The filter run a few times on a small screen of its own, so that the browser has compiled it before the first
  // painting is asked (cold, the first painting of a visit took 20 to 36 ms, warm 5 to 7): called when the Spectrum
  // first draws, in the browser's idle time.
  static warm(): void {
    const size = 64, data = new Uint8ClampedArray(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      data[i * 4] = (i * 37) & 255; data[i * 4 + 1] = (i * 101) & 255;
      data[i * 4 + 2] = (i * 13) & 255; data[i * 4 + 3] = 255;
    }
    for (let k = 0; k < 12; k++) { ZxFilter.rgba(ZxFilter.screen(data, { width: size, height: size })); }
    ZxFilter.px = new Uint8Array(0);
  }
  // A cell's own ink and paper colours (ZxScreen.tone): the mean of the softly lifted pixels drawn in each, five bits a
  // channel; a side no pixel is drawn in takes the other's.
  private static toned(soft: Uint8Array, pixels: Uint8Array, at: { at: number; width: number; k: number; cell: ZxCell },
    out: Uint8Array) {
    const sum = new Float64Array(6), n = new Uint8Array(2);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const i = at.at + y * at.width + x, side = pixels[i] === at.cell.ink ? 0 : 1, o = i * 3;
        for (let c = 0; c < 3; c++) { sum[side * 3 + c] = sum[side * 3 + c]! + soft[o + c]!; }
        n[side] = n[side]! + 1;
      }
    }
    for (let side = 0; side < 2; side++) {
      const from = n[side] ? side : 1 - side, count = Math.max(1, n[from]!);
      for (let c = 0; c < 3; c++) { out[at.k * 6 + side * 3 + c] = Math.round(sum[from * 3 + c]! / count) & 0xF8; }
    }
  }
  // The softly lifted pixels the tone is read from, kept for screens of one size.
  private static sx = new Uint8Array(0);
  private static softWork(n: number): Uint8Array {
    if (ZxFilter.sx.length !== n * 3) { ZxFilter.sx = new Uint8Array(n * 3); }
    return ZxFilter.sx;
  }
  // The tone's saturation: the painting's own, a little raised (the palette's pre-pass raises it 2.5 times, which had
  // made the paintings stark).
  static readonly softly = 1.45;
  // The screen as RGBA, to put on a canvas: each pixel its cell's own colour where the screen keeps the painting's
  // (tone), else the palette's.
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
  // The working pixels (RGB, whole numbers), kept for screens of one size.
  private static px = new Uint8Array(0);
  private static work(n: number): Uint8Array {
    if (ZxFilter.px.length !== n * 3) { ZxFilter.px = new Uint8Array(n * 3); }
    return ZxFilter.px;
  }
  private static plain(rgba: Uint8ClampedArray | Uint8Array, n: number, out: Uint8Array) {
    for (let i = 0; i < n; i++) {
      out[i * 3] = rgba[i * 4]!; out[i * 3 + 1] = rgba[i * 4 + 1]!; out[i * 3 + 2] = rgba[i * 4 + 2]!;
    }
  }
  // The pre-pass: each channel stretched to its own 1st and 99th percentile (the painting's cast undone), then
  // saturation raised about each pixel's own grey, contrast about the middle, and the darks lifted (a gamma under one).
  private static readonly hist = new Uint32Array(768);
  private static readonly stretch = new Uint8Array(768);
  private static lifted(rgba: Uint8ClampedArray | Uint8Array, n: number, out: Uint8Array, soft?: Uint8Array) {
    // Its balance read from the painting's own pixels: none left clear by it (alpha 0: the screen a likeness does not
    // reach, ZxPainting.crop), which are black and would hold its darks off the stretch.
    const hist = ZxFilter.hist.fill(0), stretch = ZxFilter.stretch, s = ZxFilter.saturation;
    let seen = 0;
    for (let i = 0; i < n; i++) {
      if (rgba[i * 4 + 3] === 0) { continue; }
      seen++; hist[rgba[i * 4]!]!++; hist[256 + rgba[i * 4 + 1]!]!++; hist[512 + rgba[i * 4 + 2]!]!++;
    }
    const tail = Math.max(1, seen) * 0.01;
    for (let c = 0; c < 3; c++) {
      let lo = 0, hi = 255;
      for (let v = 0, acc = 0; v < 256; v++) { acc += hist[c * 256 + v]!; if (acc >= tail) { lo = v; break; } }
      for (let v = 255, acc = 0; v >= 0; v--) { acc += hist[c * 256 + v]!; if (acc >= tail) { hi = v; break; } }
      const k = Math.min(ZxFilter.gain, 255 / Math.max(1, hi - lo));
      for (let v = 0; v < 256; v++) { stretch[c * 256 + v] = Math.min(255, Math.max(0, Math.trunc((v - lo) * k))); }
    }
    const curve = ZxFilter.curve;
    for (let i = 0; i < n; i++) {
      const r = stretch[rgba[i * 4]!]!, g = stretch[256 + rgba[i * 4 + 1]!]!, b = stretch[512 + rgba[i * 4 + 2]!]!;
      const grey = 0.299 * r + 0.587 * g + 0.114 * b;
      out[i * 3] = curve[ZxFilter.clamp(grey + (r - grey) * s)]!;
      out[i * 3 + 1] = curve[ZxFilter.clamp(grey + (g - grey) * s)]!;
      out[i * 3 + 2] = curve[ZxFilter.clamp(grey + (b - grey) * s)]!;
      if (soft) {
        const k = ZxFilter.softly;
        soft[i * 3] = curve[ZxFilter.clamp(grey + (r - grey) * k)]!;
        soft[i * 3 + 1] = curve[ZxFilter.clamp(grey + (g - grey) * k)]!;
        soft[i * 3 + 2] = curve[ZxFilter.clamp(grey + (b - grey) * k)]!;
      }
    }
  }
  private static clamp(v: number): number { return v <= 0 ? 0 : v >= 255 ? 255 : (v + 0.5) | 0; }
  private static readonly counts = new Uint8Array(16);
  private static readonly near = new Int32Array(64 * 16);
  // How many of a cell's pixels a colour must be nearest to before a pair is sought with it (besides black and white).
  static readonly few = 3;
  // Each of the cell's 64 pixels' weighted distance to the colours a pair is sought among: those nearest a few of its
  // pixels (a bit each), and black and white; each the sum of three of the palette's distances, read from the table.
  // at: the cell's first pixel.
  private static distances(px: Uint8Array, at: number, width: number, near: Int32Array): number {
    const far = ZxFilter.far, half = ZxFilter.half, counts = ZxFilter.counts.fill(0);
    const R = ZxFilter.r, G = ZxFilter.g, B = ZxFilter.b;
    for (let p = 0; p < 64; p++) {
      const o = (at + (p >> 3) * width + (p & 7)) * 3;
      const r = px[o]!, g = px[o + 1]!, b = px[o + 2]!;
      R[p] = r; G[p] = g; B[p] = b;
      counts[half[r]! << 1 | half[g]! << 2 | half[b]!]!++;
      counts[8 + (half[256 + r]! << 1 | half[256 + g]! << 2 | half[256 + b]!)]!++;
    }
    let lum = 0;
    for (let p = 0; p < 64; p++) { lum += 2 * R[p]! + 4 * G[p]! + 3 * B[p]!; }
    ZxFilter.penalty = lum / (64 * 9) < ZxFilter.dark ? ZxFilter.darker : 1;
    let used = 1 | (1 << 7) | (1 << 8) | (1 << 15);
    for (let c = 0; c < 16; c++) { if (counts[c]! >= ZxFilter.few) { used |= 1 << c; } }
    for (let c = 0; c < 16; c++) {
      if (!(used & (1 << c))) { continue; }
      // The tables of this colour's three channels: level, channel and whether it has it, 256 values each.
      const base = (c >> 3) * 6, tr = (base + (c & 2 ? 1 : 0)) << 8, tg = (base + 2 + (c & 4 ? 1 : 0)) << 8;
      const tb = (base + 4 + (c & 1 ? 1 : 0)) << 8, row = c * 64;
      for (let p = 0; p < 64; p++) { near[row + p] = far[tr + R[p]!]! + far[tg + G[p]!]! + far[tb + B[p]!]!; }
    }
    return used;
  }
  private static readonly r = new Uint8Array(64);
  private static readonly g = new Uint8Array(64);
  private static readonly b = new Uint8Array(64);
  // The paper and ink of one brightness whose line passes nearest the cell's pixels, summed: each pixel's distance to
  // the nearest mix of the two (by the law of cosines, from its distances to each). Normal wins a tie.
  // Packed: BRIGHT << 6 | paper << 3 | ink.
  private static pair(near: Int32Array, used: number): number {
    // The likeliest pair first (the two colours most of the cell's pixels are nearest, at the level more are), so that
    // the bound it sets cuts the others short; a pair is tried again only to be beaten, so the choice is the same.
    const guess = ZxFilter.guess(), gl = guess >> 6, gi = Math.min(guess & 7, (guess >> 3) & 7);
    const gj = Math.max(guess & 7, (guess >> 3) & 7);
    let best = ZxFilter.weighed(near, gl + gi, gl + gj, Infinity), key = (gl ? 64 : 0) | gi << 3 | gj;
    for (let level = 0; level <= 8; level += 8) {
      for (let i = 0; i < 8; i++) {
        if (!(used & (1 << (level + i)))) { continue; }
        for (let j = i; j < 8; j++) {
          if (!(used & (1 << (level + j)))) { continue; }
          let err = ZxFilter.weighed(near, level + i, level + j, best);
          if (err === best) { err = ZxFilter.weighed(near, level + i, level + j, Infinity); }
          // A tie goes to the first in the search's order (normal before BRIGHT, then by paper, then ink), as it would
          // without the guess.
          const k = (level ? 64 : 0) | i << 3 | j;
          if (err < best || (err === best && k < key)) { best = err; key = k; }
        }
      }
    }
    return key;
  }
  // A pair's error as it is weighed: more, for a dark cell, where the paper is not black.
  private static weighed(near: Int32Array, a: number, b: number, bound: number): number {
    const pen = (a & 7) === 0 ? 1 : ZxFilter.penalty;
    return pen === 1 ? ZxFilter.error(near, a, b, bound) : ZxFilter.error(near, a, b, bound / pen) * pen;
  }
  // The summed distance of a cell's pixels to the line from paper a to ink b (colours of one level, 0 to 15), given
  // up once past bound.
  private static error(near: Int32Array, a: number, b: number, bound: number): number {
    const L = ZxFilter.spans[(a >> 3) * 64 + (a & 7) * 8 + (b & 7)]!, over = L ? 1 / L : 0, pa = a * 64, pb = b * 64;
    let err = 0;
    for (let row = 0; row < 64 && err < bound; row += 8) {
      for (let p = row; p < row + 8; p++) {
        const da = near[pa + p]!, db = near[pb + p]!, dot = (da + L - db) * 0.5;
        err += dot <= 0 ? da : dot >= L ? db : Math.max(0, da - dot * dot * over);
      }
    }
    return err;
  }
  // The likeliest pair, from the counts the distances left: level << 6 | ink << 3 | paper.
  private static guess(): number {
    const counts = ZxFilter.counts;
    let level = 0, n0 = 0, n8 = 0;
    for (let c = 0; c < 8; c++) { n0 = Math.max(n0, counts[c]!); n8 = Math.max(n8, counts[8 + c]!); }
    if (n8 > n0) { level = 8; }
    let first = 0, second = -1;
    for (let c = 1; c < 8; c++) { if (counts[level + c]! > counts[level + first]!) { first = c; } }
    for (let c = 0; c < 8; c++) {
      if (c !== first && (second < 0 || counts[level + c]! > counts[level + second]!)) { second = c; }
    }
    // Only a colour the search would try (nearest a few pixels), else black or white, which it always tries.
    if (counts[level + second]! < ZxFilter.few) { second = first === 0 ? 7 : 0; }
    return level << 6 | first << 3 | second;
  }
  // Each pixel of the cell as its ink or its paper: where it falls between them (projected on the line from one to the
  // other), against the Bayer threshold for its place; flat, the nearer.
  private static draw(px: Uint8Array, at: number, cell: { width: number; chosen: number; bayer: readonly number[] },
    out: Uint8Array) {
    const { width, chosen, bayer } = cell, w = ZxFilter.weights, ink = chosen & 7, paper = (chosen >> 3) & 7;
    const a = ZxFilter.rgb(paper, chosen > 63), b = ZxFilter.rgb(ink, chosen > 63);
    const ab0 = w[0] * (b[0] - a[0]), ab1 = w[1] * (b[1] - a[1]), ab2 = w[2] * (b[2] - a[2]);
    const len = ab0 * (b[0] - a[0]) + ab1 * (b[1] - a[1]) + ab2 * (b[2] - a[2]), over = len ? 1 / len : 0;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const i = at + y * width + x, o = i * 3;
        const t = ((px[o]! - a[0]) * ab0 + (px[o + 1]! - a[1]) * ab1 + (px[o + 2]! - a[2]) * ab2) * over;
        out[i] = t > bayer[(x & 1) + 2 * (y & 1)]! ? ink : paper;
      }
    }
  }
  // Without the dither, every pixel the nearer of the two.
  static readonly flat = [0.5, 0.5, 0.5, 0.5];
  private static lengths(): Float64Array {
    const out = new Float64Array(128), w = ZxFilter.weights;
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 8; i++) {
        for (let j = 0; j < 8; j++) {
          const a = ZxFilter.rgb(i, k === 1), b = ZxFilter.rgb(j, k === 1);
          out[k * 64 + i * 8 + j] = w[0] * (a[0] - b[0]) ** 2 + w[1] * (a[1] - b[1]) ** 2 + w[2] * (a[2] - b[2]) ** 2;
        }
      }
    }
    return out;
  }
  // By level (6 tables each): red without and with, green without and with, blue without and with.
  private static distancesTable(): Int32Array {
    const out = new Int32Array(12 * 256), w = ZxFilter.weights;
    for (let level = 0; level < 2; level++) {
      const v = level ? ZxFilter.bright : ZxFilter.normal;
      for (let ch = 0; ch < 3; ch++) {
        for (let x = 0; x < 256; x++) {
          out[((level * 6 + ch * 2) << 8) + x] = w[ch]! * x * x;
          out[((level * 6 + ch * 2 + 1) << 8) + x] = w[ch]! * (x - v) * (x - v);
        }
      }
    }
    return out;
  }
  private static halves(): Uint8Array {
    const out = new Uint8Array(512);
    for (let x = 0; x < 256; x++) {
      out[x] = x > ZxFilter.normal / 2 ? 1 : 0; out[256 + x] = x > ZxFilter.bright / 2 ? 1 : 0;
    }
    return out;
  }
  private static curved(): Uint8Array {
    const out = new Uint8Array(256), { contrast, gamma } = ZxFilter;
    for (let v = 0; v < 256; v++) {
      out[v] = Math.round(255 * Math.pow(Math.min(1, Math.max(0, (v / 255 - 0.5) * contrast + 0.5)), gamma));
    }
    return out;
  }
}
