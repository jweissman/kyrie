import { afterEach, describe, expect, it } from 'bun:test';
import { ZxTransits, type ZxTransit } from '../../../web/reader/spectrum/zx-transit';
import { ZxWeather } from '../../../web/reader/spectrum/zx-weather';
import { Atmospheres } from '../../../src/presentation/atmosphere';
import { OpeningPages } from '../../../src/creation/opening-pages';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's cuts and sweeps (the
// owner, 29 November: "We should experiment with some rather intense visual effects and motion design for the zx …
// slow color sweeps, dramatic cuts/fades with light and day and so on"; OR-3058): a change the engine's hint carries
// from one moment to the next (the sky gone under or come up, a roof, the light turned) is drawn once on the place's
// painting: a cut to black going under, a fade up coming out, a wipe through a door, dawn swept in from the east,
// dusk and night drawn down from the top. Every step is the dark's ladder, whole cells: nothing lighter than the
// painting under it, no colour mixed in, no strobe; Options' Motion keeps cuts alone, or none.
class Moment {
  static of(sky: 'open' | 'roofed' | 'under', light: 'day' | 'dusk' | 'night' | 'pitch') {
    return { sky, light, levels: Atmospheres.levels({ weather: 'clear', wind: false, light, sky, words: [] }) };
  }
  // A screen of every colour, BRIGHT and not.
  static screen() {
    const width = 64, height = 32, pixels = new Uint8Array(width * height), cells = [];
    for (let k = 0; k < 32; k++) { cells.push({ ink: k % 8, paper: (k + 3) % 8, bright: k % 2 === 0 }); }
    for (let i = 0; i < pixels.length; i++) {
      const x = i % width, y = Math.floor(i / width), c = cells[(y >> 3) * 8 + (x >> 3)]!;
      pixels[i] = (x + y) % 2 ? c.ink : c.paper;
    }
    return { width, height, pixels, cells };
  }
}
describe('Interface › The Spectrum\'s cuts and sweeps', () => {
  afterEach(() => ZxTransits.reset());
  it('reads the change from the engine\'s moments: under, up, a door, dawn, dusk, night', () => {
    const k = (a: [string, string], b: [string, string]) => ZxTransits.kind({ sky: a[0], light: a[1] } as never,
      { sky: b[0], light: b[1] } as never);
    expect(k(['open', 'day'], ['under', 'dusk'])).toBe('under');
    expect(k(['under', 'dusk'], ['open', 'day'])).toBe('up');
    expect(k(['roofed', 'day'], ['open', 'day'])).toBe('door');
    expect(k(['open', 'night'], ['open', 'day'])).toBe('dawn');
    expect(k(['open', 'day'], ['open', 'dusk'])).toBe('dusk');
    expect(k(['open', 'dusk'], ['open', 'night'])).toBe('night');
    expect(k(['open', 'day'], ['open', 'day'])).toBeUndefined();
    // Under a roof the light is the lamps': no sweep.
    expect(k(['roofed', 'day'], ['roofed', 'night'])).toBeUndefined();
  });
  it('plays each change once, the first moment none, and keeps to Options\' Motion', () => {
    expect(ZxTransits.seen(Moment.of('open', 'day'), 'swept', 0)).toBeUndefined();
    expect(ZxTransits.seen(Moment.of('open', 'dusk'), 'swept', 0)?.kind).toBe('dusk');
    expect(ZxTransits.seen(Moment.of('open', 'dusk'), 'swept', 0)).toBeUndefined();
    expect(ZxTransits.seen(Moment.of('open', 'night'), 'cut', 0)).toBeUndefined();
    expect(ZxTransits.seen(Moment.of('under', 'dusk'), 'cut', 0)?.kind).toBe('under');
    expect(ZxTransits.seen(Moment.of('open', 'day'), 'none', 0)).toBeUndefined();
    const values = OpeningPages.settings.find(s => s.key === 'motion')!.values.map(v => v.id);
    expect(values[0]).toBe('swept');
  });
  it('begins in the old moment and ends in the new, slow for the light and quick for a place', () => {
    const grid = { cols: 8, rows: 4 };
    for (const kind of ['under', 'up', 'door', 'dawn', 'dusk', 'night'] as const) {
      const t: ZxTransit = { kind, from: Moment.of('open', 'night').levels, to: Moment.of('open', 'day').levels, began: 0 };
      const end = [...Array(grid.cols * grid.rows).keys()]
        .map(i => ZxTransits.extra(t, 1, { cx: i % 8, cy: Math.floor(i / 8), ...grid }));
      expect(end.every(e => e === 0 || (ZxTransits.darkens(t) && e > 0))).toBe(true);
    }
    expect(ZxTransits.ms.dawn).toBeGreaterThan(ZxTransits.ms.door * 4);
    expect(ZxTransits.ms.under).toBeLessThan(ZxTransits.ms.dawn);
  });
  it('only ever steps a cell down the dark: nothing lighter than the painting, no colour mixed in', () => {
    for (const kind of ['under', 'up', 'door', 'dawn', 'dusk', 'night'] as const) {
      const t: ZxTransit = { kind, from: Moment.of('open', 'day').levels, to: Moment.of('open', 'night').levels, began: 0 };
      for (const p of [0, 0.2, 0.5, 0.8]) {
        const base = Moment.screen(), work = ZxTransits.apply(Moment.screen(), t, p);
        work.cells.forEach((c, k) => {
          const was = base.cells[k]!;
          expect(c.ink).toBeLessThanOrEqual(was.ink);
          expect(c.paper).toBeLessThanOrEqual(was.paper);
          expect(c.bright && !was.bright).toBe(false);
        });
        // Every pixel its cell's ink or paper.
        expect([...work.pixels].every((px, i) => {
          const c = work.cells[((i / 64) >> 3) * 8 + ((i % 64) >> 3)]!;
          return px === c.ink || px === c.paper;
        })).toBe(true);
      }
    }
    expect(ZxTransits.black).toBeGreaterThan(ZxWeather.most);
  });
});
