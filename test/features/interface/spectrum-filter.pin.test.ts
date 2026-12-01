import { describe, expect, it } from 'bun:test';
import { ZxFilter, type ZxScreen } from '../../../web/reader/spectrum/zx-filter';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's paintings in black and
// white (the owner, 1 December: "we do need to fall back to a simpler rendering strategy for paintings; … they could be
// just rendered in black and white, with all coloring coming from environment or effects"): a known image gives one
// ink on one paper, every pixel the one or the other, its light alone read (no hue of the painting's kept); a grey is
// diffused to its share of ink, black stays black and white white; a dark painting's own range is stretched to the
// two, its lights reaching the ink; and a screen is drawn in well under a millisecond's worth of baselines.
class Known {
  static readonly w = ZxFilter.width;
  // An image of one colour, with some pixels painted otherwise.
  static image(fill: [number, number, number], paint: (x: number, y: number) => [number, number, number] | undefined,
    w = Known.w, h = ZxFilter.height) {
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const [r, g, b] = paint(x, y) ?? fill, i = (y * w + x) * 4;
        data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
      }
    }
    return data;
  }
  // The share of a region's pixels that are ink.
  static lit(screen: ZxScreen, x0: number, y0: number, [x1, y1]: [number, number]): number {
    let n = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) { n += screen.pixels[y * screen.width + x] ? 1 : 0; }
    }
    return n / ((x1 - x0) * (y1 - y0));
  }
}

describe('Interface › The Spectrum\'s paintings in black and white', () => {
  it('draws one ink on one paper, every pixel the one or the other, whatever the painting\'s hues', () => {
    // A red, a green and a blue of one light, and a white and a black.
    const image = Known.image([0, 0, 0], (x) => x < 48 ? [200, 30, 30] : x < 96 ? [30, 140, 30] : x < 144
      ? [40, 40, 240] : x < 192 ? [255, 255, 255] : undefined);
    const screen = ZxFilter.screen(image, { lift: false });
    expect(screen.cells).toHaveLength(32 * 24);
    expect(new Set(screen.cells.map(c => `${c.ink}/${c.paper}/${c.bright}`))).toEqual(new Set(['7/0/true']));
    expect(new Set(screen.pixels)).toEqual(new Set([0, 7]));
    expect(screen.tone).toBeUndefined();
    // The RGBA drawn has two colours alone: the ink and the paper.
    const rgba = ZxFilter.rgba(screen), seen = new Set<string>();
    for (let i = 0; i < rgba.length; i += 4) { seen.add(`${rgba[i]},${rgba[i + 1]},${rgba[i + 2]},${rgba[i + 3]}`); }
    expect(seen).toEqual(new Set(['0,0,0,255', '255,255,255,255']));
    // Black is paper, white is ink, every pixel; the hues by their light alone (green the lightest of the three).
    expect(Known.lit(screen, 200, 0, [256, 192])).toBe(0);
    expect(Known.lit(screen, 150, 8, [190, 184])).toBe(1);
    const [red, green, blue] = [[4, 44], [52, 92], [100, 140]].map(([a, b]) => Known.lit(screen, a!, 8, [b!, 184]));
    expect(green!).toBeGreaterThan(red!);
    expect(red!).toBeGreaterThan(blue!);
    // An ink asked: the lit pixels in it.
    const cyan = ZxFilter.screen(image, { lift: false, ink: 5, bright: false });
    expect(new Set(cyan.pixels)).toEqual(new Set([0, 5]));
    expect(cyan.cells[0]).toEqual({ ink: 5, paper: 0, bright: false });
  });
  it('diffuses a grey to its share of ink, never a grid over the darks', () => {
    // Near its share, and more the lighter (Atkinson's lets a quarter of the error go, so a grey drifts a little
    // toward the nearer of the two: the contrast its look is known by).
    const shares = [64, 128, 192].map(v => {
      const screen = ZxFilter.screen(Known.image([v, v, v], () => undefined), { lift: false });
      const lit = Known.lit(screen, 16, 16, [240, 176]);
      expect(Math.abs(lit - v / 255)).toBeLessThan(0.1);
      return lit;
    });
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
    // A near black is all but black: no lattice of lit pixels laid over a painting's shadow.
    const dark = ZxFilter.screen(Known.image([8, 8, 8], () => undefined), { lift: false });
    expect(Known.lit(dark, 0, 0, [256, 192])).toBeLessThan(0.04);
  });
  it('stretches a dark painting to its own range, its lights reaching the ink and its dark still black', () => {
    // A dark brown ground, a dim warm figure in it: unstretched the figure is mostly paper.
    const image = Known.image([20, 14, 10], (x, y) => x > 96 && x < 160 && y > 48 && y < 160 ? [110, 80, 40]
      : undefined);
    const lifted = ZxFilter.screen(image), flat = ZxFilter.screen(image, { lift: false });
    expect(Known.lit(lifted, 104, 56, [152, 152])).toBeGreaterThan(0.9);
    expect(Known.lit(flat, 104, 56, [152, 152])).toBeLessThan(0.5);
    expect(Known.lit(lifted, 0, 0, [80, 192])).toBe(0);
  });
  it('leaves the screen a likeness does not reach paper, and out of the stretch', () => {
    const image = Known.image([200, 200, 200], (x) => x < 128 ? [60, 60, 60] : undefined);
    for (let y = 0; y < ZxFilter.height; y++) { for (let x = 0; x < 64; x++) { image[(y * Known.w + x) * 4 + 3] = 0; } }
    const screen = ZxFilter.screen(image);
    expect(Known.lit(screen, 0, 0, [64, 192])).toBe(0);
    // The likeness's own dark (60) is its darkest, stretched to black: its range is its own, not the clear part's.
    expect(Known.lit(screen, 72, 8, [120, 184])).toBeLessThan(0.05);
    expect(Known.lit(screen, 136, 8, [248, 184])).toBeGreaterThan(0.95);
  });
  it('draws a screen far cheaper than the hue filter it replaced', () => {
    // Timed against a baseline measured beside it (a fixed pass over the same image, a weighted distance per pixel,
    // sixteen times), the least of nine runs compared: noise on a loaded runner only ever adds time. The hue filter
    // read 2.3 baselines on a painting's like and 7 on noise (its bounds 6 and 16); this reads about a third of one on
    // either (0.6 ms in Bun against 4.6 and 13.5 for the hue filter, 1 December), held under one.
    const baseline = (image: Uint8ClampedArray) => {
      let sum = 0;
      for (let k = 0; k < 16; k++) {
        for (let i = 0; i < image.length; i += 4) {
          const r = image[i]! - 128, g = image[i + 1]! - 128, b = image[i + 2]! - 128;
          sum += (r * r * 2 + g * g * 4 + b * b * 3) >>> 3;
        }
      }
      return sum;
    };
    const timed = (f: () => unknown) => { const t = performance.now(); f(); return performance.now() - t; };
    const ratio = (image: Uint8ClampedArray) => {
      for (let i = 0; i < 5; i++) { ZxFilter.screen(image); baseline(image); }
      const filter: number[] = [], base: number[] = [];
      for (let i = 0; i < 9; i++) {
        base.push(timed(() => baseline(image)));
        filter.push(timed(() => ZxFilter.screen(image)));
      }
      return Math.min(...filter) / Math.min(...base);
    };
    const smooth = Known.image([0, 0, 0], (x, y) => [(x + y * 0.3) & 255, (140 + Math.sin(x / 20) * 60 + y * 0.2) & 255,
      (60 + y * 0.8) & 255]);
    const noise = Known.image([0, 0, 0], (x, y) => [(x * 37 + y * 11) % 256, (x * 13 + y * 29) % 256,
      (x * 7 + y * 41) % 256]);
    expect(ratio(smooth)).toBeLessThan(1);
    expect(ratio(noise)).toBeLessThan(1);
  });
  it('fills a screen of any whole number of cells, as large as the page, and refuses one of part cells', () => {
    const w = 152, h = 320, data = new Uint8ClampedArray(w * h * 4).fill(255);
    const screen = ZxFilter.screen(data, { width: w, height: h, lift: false });
    expect(screen.cells).toHaveLength((w / 8) * (h / 8));
    expect([screen.width, screen.height]).toEqual([w, h]);
    expect(screen.pixels.every(p => p === 7)).toBe(true);
    expect(ZxFilter.rgba(screen)).toHaveLength(w * h * 4);
    expect(() => ZxFilter.screen(data, { width: 150, height: 320 })).toThrow(/whole cells/);
    // The same image the same screen, whatever was drawn between (its working rows kept).
    const image = Known.image([60, 75, 100], (x, y) => (x + y) % 16 < 8 ? [200, 120, 40] : undefined);
    const before = ZxFilter.screen(image);
    ZxFilter.screen(data, { width: w, height: h });
    expect(ZxFilter.screen(image)).toEqual(before);
  });
});
