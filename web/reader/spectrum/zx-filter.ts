// The Spectrum's painting filter (the owner, 28 and 29 November; doc/design/direction-2026-11-28-spectrum.md): a
// painting already cover-cropped to the Spectrum's 256×192, quantized to its fifteen colours (eight, at two
// brightnesses, black once), each 8×8 cell given its two (an ink and a paper, both of one brightness, the two that fit
// it best) and every pixel of the cell drawn as one or the other: the attribute clash, which is the look. Pure, on
// typed arrays, so that the browser runs it on a canvas's pixels and a spec runs it on a known image.
// What the lead's spike found (zx.py, 29 November), and what was judged here on a sheet of twelve paintings, warm, cool
// and dark (scratch spectrum-tune; the contact sheet's paintings page):
// - a 2×2 ordered dither between the cell's two colours reads far better than the nearer of them (flat lost most
//   mid-tones to black): the default;
// - a warm painting collapsed to red, yellow and black. A pre-pass undoes the cast first: each channel stretched to its
//   own 1st and 99th percentile (a grey-world balance), then saturation raised, contrast a little, the darks lifted.
//   The sea and the night sky then reach blue and cyan, the woods green;
// - a cell's pair is the one whose line from paper to ink passes nearest its pixels (what the dither can mix), not the
//   pair whose nearer colour is nearest: the greys of stone and plaster keep their detail as black and white mixed.
export interface ZxCell { ink: number; paper: number; bright: boolean }
export interface ZxScreen {
  // Each pixel's colour, 0 to 7 (black, blue, red, magenta, green, cyan, yellow, white), row by row, 256 a row; and
  // each cell's attributes, 32 a row, 24 rows.
  pixels: Uint8Array; cells: ZxCell[];
}
// dither: the 2×2 ordered dither (else each pixel the nearer); lift: the pre-pass (else the pixels as they come).
export interface ZxOptions { dither?: boolean; lift?: boolean }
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
  static readonly contrast = 1.12;
  static readonly gamma = 0.8;
  // A perceptual-ish weighting of a colour's difference: green counts most (the spike's).
  static readonly weights = [2, 4, 3] as const;
  // Each pair's squared length (paper to ink, weighted), by level, paper and ink.
  private static readonly spans = ZxFilter.lengths();
  // The screen from 256×192 pixels of RGBA (a canvas's data, or a spec's).
  static screen(rgba: Uint8ClampedArray | Uint8Array, options: ZxOptions = {}): ZxScreen {
    const { width, height, cell } = ZxFilter, n = width * height;
    if (rgba.length < n * 4) { throw new Error(`the filter wants ${width}×${height} pixels`); }
    const px = options.lift === false ? ZxFilter.plain(rgba, n) : ZxFilter.lifted(ZxFilter.balanced(rgba, n), n);
    const pixels = new Uint8Array(n), cells: ZxCell[] = [], near = new Float64Array(cell * cell * 16);
    for (let cy = 0; cy < height; cy += cell) {
      for (let cx = 0; cx < width; cx += cell) {
        const used = ZxFilter.distances(px, cx, cy, near), chosen = ZxFilter.pair(near, used);
        cells.push(chosen);
        ZxFilter.draw(px, { cx, cy, chosen, dither: options.dither !== false }, pixels);
      }
    }
    return { pixels, cells };
  }
  // The screen as RGBA, to put on a canvas.
  static rgba(screen: ZxScreen, out = new Uint8ClampedArray(ZxFilter.width * ZxFilter.height * 4)): Uint8ClampedArray {
    const { width, cell } = ZxFilter, row = width / cell;
    for (let i = 0; i < screen.pixels.length; i++) {
      const x = i % width, y = (i - x) / width, at = screen.cells[(y >> 3) * row + (x >> 3)]!, c = screen.pixels[i]!;
      const v = at.bright ? ZxFilter.bright : ZxFilter.normal;
      out[i * 4] = c & 2 ? v : 0; out[i * 4 + 1] = c & 4 ? v : 0; out[i * 4 + 2] = c & 1 ? v : 0; out[i * 4 + 3] = 255;
    }
    return out;
  }
  private static plain(rgba: Uint8ClampedArray | Uint8Array, n: number): Float64Array {
    const out = new Float64Array(n * 3);
    for (let i = 0; i < n * 3; i++) { out[i] = rgba[(i - (i % 3)) / 3 * 4 + (i % 3)]!; }
    return out;
  }
  // Each channel stretched to its own 1st and 99th percentile: the painting's cast undone.
  static balanced(rgba: Uint8ClampedArray | Uint8Array, n: number): Uint8ClampedArray {
    const out = new Uint8ClampedArray(n * 4), hist = new Uint32Array(256), tail = n * 0.01;
    for (let c = 0; c < 3; c++) {
      hist.fill(0);
      for (let i = 0; i < n; i++) { hist[rgba[i * 4 + c]!]!++; }
      let lo = 0, hi = 255;
      for (let v = 0, acc = 0; v < 256; v++) { acc += hist[v]!; if (acc >= tail) { lo = v; break; } }
      for (let v = 255, acc = 0; v >= 0; v--) { acc += hist[v]!; if (acc >= tail) { hi = v; break; } }
      const k = 255 / Math.max(1, hi - lo);
      for (let i = 0; i < n; i++) { out[i * 4 + c] = (rgba[i * 4 + c]! - lo) * k; }
    }
    return out;
  }
  // Saturation raised about each pixel's own grey, contrast about the middle, and the darks lifted (a gamma under one).
  private static lifted(rgba: Uint8ClampedArray, n: number): Float64Array {
    const out = new Float64Array(n * 3), { saturation, contrast, gamma } = ZxFilter, curve = new Float32Array(256);
    for (let v = 0; v < 256; v++) {
      curve[v] = 255 * Math.pow(Math.min(1, Math.max(0, (v / 255 - 0.5) * contrast + 0.5)), gamma);
    }
    for (let i = 0; i < n; i++) {
      const r = rgba[i * 4]!, g = rgba[i * 4 + 1]!, b = rgba[i * 4 + 2]!, grey = 0.299 * r + 0.587 * g + 0.114 * b;
      out[i * 3] = curve[Math.round(Math.min(255, Math.max(0, grey + (r - grey) * saturation)))]!;
      out[i * 3 + 1] = curve[Math.round(Math.min(255, Math.max(0, grey + (g - grey) * saturation)))]!;
      out[i * 3 + 2] = curve[Math.round(Math.min(255, Math.max(0, grey + (b - grey) * saturation)))]!;
    }
    return out;
  }
  private static readonly counts = new Uint8Array(16);
  // How many of a cell's pixels a colour must be nearest to before a pair is sought with it (besides black and white).
  static readonly few = 3;
  // Each of the cell's 64 pixels' weighted distance to the colours a pair is sought among: those nearest a few of its
  // pixels (a bit each), and black and white. A channel of a colour is nothing or its level's value, so a pixel's
  // nearest colour of a level is the nearer of the two in each channel, and its distance to any colour the sum of
  // three of its six channel terms (kept for each level in terms); only the colours sought are summed into near.
  private static distances(px: Float64Array, cx: number, cy: number, near: Float64Array): number {
    const [wr, wg, wb] = ZxFilter.weights, { normal, bright, cell } = ZxFilter, terms = ZxFilter.terms;
    const counts = ZxFilter.counts.fill(0);
    for (let p = 0; p < 64; p++) {
      const at = ((cy + (p >> 3)) * ZxFilter.width + cx + (p & 7)) * 3, r = px[at]!, g = px[at + 1]!, b = px[at + 2]!;
      for (let level = 0; level < 2; level++) {
        const v = level ? bright : normal, t = p * 12 + level * 6, half = v / 2;
        terms[t] = wr * r * r; terms[t + 1] = wr * (r - v) * (r - v); terms[t + 2] = wg * g * g;
        terms[t + 3] = wg * (g - v) * (g - v); terms[t + 4] = wb * b * b; terms[t + 5] = wb * (b - v) * (b - v);
        counts[level * 8 + ((r > half ? 2 : 0) | (g > half ? 4 : 0) | (b > half ? 1 : 0))]!++;
      }
    }
    let used = 1 | (1 << 7) | (1 << 8) | (1 << 15);
    for (let c = 0; c < 16; c++) { if (counts[c]! >= ZxFilter.few) { used |= 1 << c; } }
    for (let c = 0; c < 16; c++) {
      if (!(used & (1 << c))) { continue; }
      const at = (c >> 3) * 6, t0 = at + (c & 2 ? 1 : 0), t1 = at + 2 + (c & 4 ? 1 : 0), t2 = at + 4 + (c & 1 ? 1 : 0);
      for (let p = 0; p < cell * cell; p++) {
        near[p * 16 + c] = terms[p * 12 + t0]! + terms[p * 12 + t1]! + terms[p * 12 + t2]!;
      }
    }
    return used;
  }
  private static readonly terms = new Float64Array(64 * 12);
  // The paper and ink of one brightness whose line passes nearest the cell's pixels, summed: each pixel's distance to
  // the nearest mix of the two (by the law of cosines, from its distances to each). Normal wins a tie.
  private static pair(near: Float64Array, used: number): ZxCell {
    let best = Infinity, chosen: ZxCell = { ink: 7, paper: 0, bright: false };
    for (const level of [0, 8]) {
      for (let i = 0; i < 8; i++) {
        if (!(used & (1 << (level + i)))) { continue; }
        for (let j = i; j < 8; j++) {
          if (!(used & (1 << (level + j)))) { continue; }
          const L = ZxFilter.spans[(level ? 64 : 0) + i * 8 + j]!, over = L ? 1 / L : 0;
          let err = 0;
          for (let p = 0; p < 64 && err < best; p++) {
            const da = near[p * 16 + level + i]!, db = near[p * 16 + level + j]!, dot = (da + L - db) * 0.5;
            err += !L || dot <= 0 ? da : dot >= L ? db : da - dot * dot * over;
          }
          if (err < best) { best = err; chosen = { ink: j, paper: i, bright: level === 8 }; }
        }
      }
    }
    return chosen;
  }
  // Each pixel of the cell as its ink or its paper: where it falls between them (projected on the line from one to the
  // other), against the Bayer threshold for its place; flat, the nearer.
  private static draw(px: Float64Array, at: { cx: number; cy: number; chosen: ZxCell; dither: boolean },
    out: Uint8Array) {
    const { cx, cy, chosen, dither } = at, w = ZxFilter.weights;
    const a = ZxFilter.rgb(chosen.paper, chosen.bright), b = ZxFilter.rgb(chosen.ink, chosen.bright);
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const len = w[0] * ab[0] * ab[0] + w[1] * ab[1] * ab[1] + w[2] * ab[2] * ab[2];
    for (let y = cy; y < cy + ZxFilter.cell; y++) {
      for (let x = cx; x < cx + ZxFilter.cell; x++) {
        const i = y * ZxFilter.width + x;
        const t = !len ? 0 : (w[0] * (px[i * 3]! - a[0]) * ab[0] + w[1] * (px[i * 3 + 1]! - a[1]) * ab[1]
          + w[2] * (px[i * 3 + 2]! - a[2]) * ab[2]) / len;
        out[i] = t > (dither ? ZxFilter.bayer[(x & 1) + 2 * (y & 1)]! : 0.5) ? chosen.ink : chosen.paper;
      }
    }
  }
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
}
