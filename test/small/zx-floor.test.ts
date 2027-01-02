import { describe, expect, it } from 'bun:test';
import { ZxColour } from '../../web/reader/spectrum/zx-colour';
import { ZxFilter, type ZxScreen } from '../../web/reader/spectrum/zx-filter';
import { ZxFloor } from '../../web/reader/spectrum/zx-floor';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';

// Words told where one walks lie over a still of the floor in the Spectrum's dress too (OR-14352): the likeness of
// whoever is spoken with stands on it on whole cells, and all the rest of the screen is the floor's.
const lit = (cols: number, rows: number, ink: number): ZxScreen => {
  const rgba = new Uint8Array(cols * rows * 256).fill(255), size = { width: cols * 8, height: rows * 8 };
  return ZxColour.dress(ZxFilter.screen(rgba, { ...size, lift: false }), { ink, bright: false });
};

describe('a still of the floor under what is said', () => {
  it('has the likeness on whole cells of it, in its own ink, with a line and a black edge, and no other changed', () => {
    const at = { left: 2, top: 3, width: 4, height: 5 }, made = ZxFloor.laid(lit(12, 10, 5), lit(4, 5, 7), at);
    const pixel = (x: number, y: number) => made.pixels[y * made.width + x];
    expect([pixel(15, 30), pixel(16, 30), pixel(17, 30), pixel(18, 30), pixel(45, 30), pixel(46, 30), pixel(48, 30)])
      .toEqual([5, 0, 0, 7, 7, 0, 5]);
    const dark = ZxFloor.laid(lit(12, 10, 5), { ...lit(4, 5, 7), pixels: new Uint8Array(32 * 40) }, at);
    const line = (x: number, y: number) => dark.pixels[y * dark.width + x];
    expect([line(18, 40), line(19, 40), line(44, 40), line(45, 40), line(30, 26), line(30, 27), line(30, 61),
      line(17, 26)]).toEqual([7, 0, 0, 7, 7, 0, 7, 0]);
    expect([pixel(30, 23), pixel(30, 24), pixel(30, 26), pixel(30, 61), pixel(30, 62), pixel(30, 64)])
      .toEqual([5, 0, 7, 7, 0, 5]);
    const inks = made.cells.map(c => c.ink);
    expect([inks.filter(i => i === 7).length, inks[3 * 12 + 2], inks[3 * 12 + 1]]).toEqual([20, 7, 5]);
    expect([...made.tone!.subarray((3 * 12 + 2) * 6, (3 * 12 + 2) * 6 + 3)]).toEqual(ZxFilter.rgb(7, false));
  });
  it('leaves the floor to be seen over it and to either side, on a desk and on a phone', () => {
    for (const [width, height] of [[1280, 800], [390, 844], [820, 1180], [1920, 1080]] as const) {
      const clear = ZxGrids.clear(ZxGrids.of(width, height, 1)), at = ZxFloor.stands(clear);
      expect(at.top).toBeGreaterThanOrEqual(clear.top + 2);
      expect(at.left).toBeGreaterThan(clear.left);
      expect(at.left + at.width).toBeLessThan(clear.left + clear.width);
      expect(at.top + at.height).toBeLessThan(clear.top + clear.height);
    }
  });
});
