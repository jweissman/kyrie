import { describe, expect, it } from 'bun:test';
import { ZxFilter, type ZxScreen } from '../../../web/reader/spectrum/zx-filter';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's painting filter (the
// owner, 28 and 29 November, OR-2222: "rendered the paintings but in zx spectrum colors and resolution; hopefully a
// cheap filter just at the browser level"): a known 256×192 image gives the attribute cells it should, each 8×8 cell
// one ink and one paper of one brightness with every pixel one of the two; the 2×2 dither mixes a cell's two colours;
// the pre-pass lets a cool region of a warm painting reach blue; and a screen is filtered in a few milliseconds.
class Known {
  static readonly w = ZxFilter.width;
  // An image of one colour, with some cells painted otherwise.
  static image(fill: [number, number, number], paint: (x: number, y: number) => [number, number, number] | undefined) {
    const data = new Uint8ClampedArray(Known.w * ZxFilter.height * 4);
    for (let y = 0; y < ZxFilter.height; y++) {
      for (let x = 0; x < Known.w; x++) {
        const [r, g, b] = paint(x, y) ?? fill, i = (y * Known.w + x) * 4;
        data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
      }
    }
    return data;
  }
  static cell(screen: ZxScreen, cx: number, cy: number) { return screen.cells[cy * 32 + cx]!; }
  static pixels(screen: ZxScreen, cx: number, cy: number): number[][] {
    return Array.from({ length: 8 }, (_, y) => Array.from({ length: 8 }, (_, x) =>
      screen.pixels[(cy * 8 + y) * Known.w + cx * 8 + x]!));
  }
}

describe('Interface › The Spectrum\'s painting filter', () => {
  it('gives each 8×8 cell its ink and paper, of one brightness, every pixel one of the two', () => {
    // Cell (0, 0) the Spectrum's red; cell (1, 0) BRIGHT white at its left half and BRIGHT blue at its right; cell
    // (2, 0) a middle grey; the rest black.
    const image = Known.image([0, 0, 0], (x, y) => y >= 8 ? undefined : x < 8 ? [215, 0, 0]
      : x < 12 ? [255, 255, 255] : x < 16 ? [0, 0, 255] : x < 24 ? [128, 128, 128] : undefined);
    const screen = ZxFilter.screen(image, { lift: false });
    expect(screen.cells).toHaveLength(32 * 24);
    expect(Known.cell(screen, 0, 0)).toEqual({ ink: 2, paper: 0, bright: false });
    expect(Known.pixels(screen, 0, 0).flat().every(p => p === 2)).toBe(true);
    expect(Known.cell(screen, 1, 0)).toEqual({ ink: 7, paper: 1, bright: true });
    expect(Known.pixels(screen, 1, 0)[0]).toEqual([7, 7, 7, 7, 1, 1, 1, 1]);
    // A cell of black alone keeps black as its paper.
    expect(Known.cell(screen, 5, 5).paper).toBe(0);
    expect(Known.pixels(screen, 5, 5).flat().every(p => p === 0)).toBe(true);
    // Every pixel is its cell's ink or paper: the attribute clash.
    for (let cy = 0; cy < 24; cy++) {
      for (let cx = 0; cx < 32; cx++) {
        const c = Known.cell(screen, cx, cy);
        expect(Known.pixels(screen, cx, cy).flat().every(p => p === c.ink || p === c.paper)).toBe(true);
      }
    }
    // And the RGBA drawn is the Spectrum's colours at the cell's brightness.
    const rgba = ZxFilter.rgba(screen);
    const at = (x: number, y: number) => [...rgba.slice((y * Known.w + x) * 4).slice(0, 4)];
    expect(at(0, 0)).toEqual([215, 0, 0, 255]);
    expect(at(8, 0)).toEqual([255, 255, 255, 255]);
    expect(at(12, 0)).toEqual([0, 0, 255, 255]);
  });
  it('mixes a cell\'s two colours by the 2×2 dither, the nearer of them flat', () => {
    const image = Known.image([128, 128, 128], () => undefined);
    const dithered = ZxFilter.screen(image, { lift: false });
    const flat = ZxFilter.screen(image, { lift: false, dither: false });
    expect(Known.cell(dithered, 4, 4)).toEqual({ ink: 7, paper: 0, bright: false });
    // 128 of 215 is 0.6 of the way from black to white: two of each four pixels white, on the diagonal.
    expect(Known.pixels(dithered, 4, 4).slice(0, 2).map(r => r.slice(0, 4))).toEqual([[7, 0, 7, 0], [0, 7, 0, 7]]);
    expect(Known.pixels(flat, 4, 4).flat().every(p => p === 7)).toBe(true);
  });
  it('lets a cool region of a warm painting reach blue, where without the pre-pass it is black and white', () => {
    // A warm brown over a dark slate, as the paintings' cast has it.
    const image = Known.image([170, 110, 60], (_, y) => y >= 96 ? [60, 75, 100] : undefined);
    const blue = (s: ZxScreen) => s.cells.slice(12 * 32).filter(c => [c.ink, c.paper].includes(1)).length;
    expect(blue(ZxFilter.screen(image))).toBe(12 * 32);
    expect(blue(ZxFilter.screen(image, { lift: false }))).toBe(0);
  });
  it('keeps a dark warm painting\'s dark black, never a field of blue', () => {
    // The lead's spike (29 November): the hierophant's and the sphinx's dark brown grounds, each channel stretched to
    // its own percentiles, had come up a full blue. A dark brown ground, a warm figure in it.
    const image = Known.image([34, 24, 16], (x, y) => x > 96 && x < 160 && y > 48 && y < 160 ? [150, 100, 40]
      : (x + y) % 23 === 0 ? [60, 44, 30] : undefined);
    const screen = ZxFilter.screen(image);
    const at = (k: number) => ({ x: (k % 32) * 8, y: Math.floor(k / 32) * 8 });
    const ground = screen.cells.filter((_, k) => at(k).x < 80 || at(k).x > 168);
    const blue = ground.filter(c => [c.ink, c.paper].some(v => v === 1 || v === 5));
    expect(blue.length).toBe(0);
    expect(ground.filter(c => c.paper === 0).length / ground.length).toBeGreaterThan(0.9);
    // The figure stays warm: red or yellow in its cells.
    const figure = screen.cells.filter((_, k) => at(k).x > 104 && at(k).x < 152 && at(k).y > 56 && at(k).y < 152);
    const warm = figure.filter(c => [c.ink, c.paper].some(v => v === 2 || v === 6));
    expect(warm.length / figure.length).toBeGreaterThan(0.8);
  });
  it('filters a screen in a few milliseconds once warm', () => {
    // Timed against a baseline measured beside it, not against the wall clock alone: a loaded runner slows both
    // alike (lookbook-1129's lane, run 46250254968: the painting's 20.1 ms against a bound of 20, where the nightly had
    // read it in a third of that). The baseline is a fixed pass over the same image (a weighted distance per pixel,
    // sixteen times), each filter timed between two of its runs, the medians of nine compared.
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
    const mid = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
    const ratio = (image: Uint8ClampedArray) => {
      for (let i = 0; i < 5; i++) { ZxFilter.screen(image); baseline(image); }
      const filter: number[] = [], base: number[] = [];
      for (let i = 0; i < 9; i++) {
        base.push(timed(() => baseline(image)));
        filter.push(timed(() => ZxFilter.screen(image)));
      }
      return mid(filter) / mid(base);
    };
    // A painting's like: smooth, a few colours a cell. About 2.3 baselines in Bun here (4.2 ms against 1.8); a
    // painting in Chromium about 5 ms (from about 7: the report of OR-2419).
    const smooth = Known.image([0, 0, 0], (x, y) => [(x + y * 0.3) & 255, (140 + Math.sin(x / 20) * 60 + y * 0.2) & 255,
      (60 + y * 0.8) & 255]);
    expect(ratio(smooth)).toBeLessThan(6);
    // Noise is the worst case (every colour nearest a few pixels of every cell, so every pair is tried): about 7
    // baselines here; its bound, as the painting's, a little over twice what is read.
    const noise = Known.image([0, 0, 0], (x, y) => [(x * 37 + y * 11) % 256, (x * 13 + y * 29) % 256,
      (x * 7 + y * 41) % 256]);
    expect(ratio(noise)).toBeLessThan(16);
  });
  it('fills a screen of any whole number of cells, as large as the page, and refuses one of part cells', () => {
    const w = 152, h = 320, data = new Uint8ClampedArray(w * h * 4).fill(255);
    const screen = ZxFilter.screen(data, { width: w, height: h, lift: false });
    expect(screen.cells).toHaveLength((w / 8) * (h / 8));
    expect([screen.width, screen.height]).toEqual([w, h]);
    expect(screen.cells.every(c => c.ink === 7 || c.paper === 7)).toBe(true);
    expect(ZxFilter.rgba(screen)).toHaveLength(w * h * 4);
    expect(() => ZxFilter.screen(data, { width: 150, height: 320 })).toThrow(/whole cells/);
  });
  it('is warmed on a small screen of its own and gives the same screen after', () => {
    const image = Known.image([60, 75, 100], (x, y) => (x + y) % 16 < 8 ? [200, 120, 40] : undefined);
    const before = ZxFilter.screen(image);
    ZxFilter.warm();
    expect(ZxFilter.screen(image)).toEqual(before);
  });
  it('keeps a likeness\'s skin a mix of white and yellow, where a place\'s saturation washes it yellow', () => {
    // A face's warm mid-tone between a white and a dark ground (OR-3063: "some of it is unreadable mess").
    const image = Known.image([20, 16, 14], (x, y) => x < 32 && y < 32 ? [250, 250, 250]
      : x >= 64 && x < 192 && y >= 48 && y < 144 ? [196, 150, 116] : undefined);
    const yellow = (s: ZxScreen) => {
      let n = 0;
      for (let y = 48; y < 144; y++) {
        for (let x = 64; x < 192; x++) { n += s.pixels[y * Known.w + x] === 6 ? 1 : 0; }
      }
      return n;
    };
    const place = ZxFilter.screen(image), face = ZxFilter.screen(image, { saturation: ZxFilter.likeness });
    expect(ZxFilter.likeness).toBeLessThan(ZxFilter.saturation);
    expect(yellow(face)).toBeLessThan(yellow(place) * 0.8);
    expect(Known.cell(face, 31, 23)).toEqual(Known.cell(place, 31, 23));
  });
});
