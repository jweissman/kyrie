import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxFilter, type ZxScreen } from '../../../web/reader/spectrum/zx-filter';
import { ZxTone } from '../../../web/reader/spectrum/zx-tone';
import { ZxRows } from '../../../web/reader/spectrum/zx-rows';
import { ZxColour } from '../../../web/reader/spectrum/zx-colour';
import { Indicator } from '../../../src/presentation/indicator';
import { Atmospheres } from '../../../src/presentation/atmosphere';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's dress and its three
// exceptions (the owner, 1 December): nothing a Spectrum could not draw (spectrum-frame.pin), but
// - 24-bit colour for the weather alone ("willing to allow 24-bit colour for this alone"; the paintings' share of it
//   superseded the same day: a painting is one ink on black, "all coloring coming from environment or effects"):
//   the painting's own hues are never kept, and the rain and the fog are drawn on its ink;
// - 8-bit, sparingly, for a smooth change alone ("8-bit color sparing just for smooth color interpolation"): the way
//   from day to night in 256 steps, the ink carried toward moonlight and keeping part of its hue;
// - the Atlas's indicator a gradient of its opportunities' colours, even a flowing one ("allowed to be a gradient,
//   even a flowing one, on every platform"): on the bar alone, never on words, slowly, still under reduced motion.
const css = readFileSync('web/reader/spectrum.css', 'utf8');
class Painted {
  // A painting of 4×3 cells: a warm left half, a cool right half, each cell a light and a dark of its own colour.
  static rgba(): Uint8ClampedArray {
    const cols = 4, rows = 3, width = cols * 8, height = rows * 8, rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const o = (y * width + x) * 4, warm = x < width / 2, light = (x + y) % 2 ? 1 : 0.55;
        rgba.set([(warm ? 200 : 60) * light, (warm ? 120 : 140) * light, (warm ? 60 : 200) * light, 255], o);
      }
    }
    return rgba;
  }
  // Its screen in an ink (green, BRIGHT, as the woods give it).
  static screen(): ZxScreen {
    return ZxColour.dress(ZxFilter.screen(Painted.rgba(), { width: 32, height: 24 }), { ink: 4, bright: true });
  }
  static hue(tone: Uint8Array, at: number): number { return tone[at + 1]! - tone[at + 2]!; }
}

describe('Interface › The Spectrum\'s dress and its three exceptions', () => {
  it('keeps none of a painting\'s own colours: one ink on black, and only the weather between', () => {
    const s = ZxFilter.screen(Painted.rgba(), { width: 32, height: 24 });
    expect(s.tone).toBeUndefined();
    const colours = (rgba: Uint8ClampedArray) => {
      const seen = new Set<string>();
      for (let i = 0; i < rgba.length; i += 4) { seen.add(`${rgba[i]},${rgba[i + 1]},${rgba[i + 2]}`); }
      return seen;
    };
    // The warm half and the cool half drawn in the one ink: two colours on the screen, the ink and the paper.
    expect(colours(ZxFilter.rgba(s))).toEqual(new Set(['0,0,0', '255,255,255']));
    expect(colours(ZxFilter.rgba(Painted.screen()))).toEqual(new Set(['0,0,0', '0,255,0']));
    // No one asks the filter for a painting's own colours any more.
    const asking = [...new Glob('web/reader/**/*.{ts,tsx}').scanSync('.')]
      .filter(f => /tone: true/.test(readFileSync(f, 'utf8')));
    expect(asking).toEqual([]);
  });
  it('carries the night in 8-bit steps, the ink keeping part of its hue, moody and never one blue', () => {
    const s = Painted.screen(), at = (dark: number) => ZxTone.toned(s, dark);
    // Steps of the change, never of the colour: 256 of them over the way.
    expect([0.1, 0.33, 0.5].map(v => ZxTone.stepped(v) * 255 % 1)).toEqual([0, 0, 0]);
    // Smooth: a twentieth of a step of the dark moves no colour by more than a few levels.
    let worst = 0;
    for (let d = 0; d < 4; d += 0.05) {
      const a = at(d), b = at(d + 0.05);
      for (let i = 0; i < a.length; i++) { worst = Math.max(worst, Math.abs(a[i]! - b[i]!)); }
    }
    expect(worst).toBeLessThanOrEqual(12);
    // Darker the further into the night, the green still green rather than blue, the paper black.
    const light = (t: Uint8Array) => t.reduce((n, v) => n + v, 0);
    expect(light(at(3))).toBeLessThan(light(at(1)));
    expect(light(at(1))).toBeLessThan(light(at(0)));
    const night = at(Atmospheres.dark.night);
    expect(Painted.hue(night, 0)).toBeGreaterThan(0);
    expect([night[3], night[4], night[5]]).toEqual([0, 0, 0]);
    // Pitch dark is darker still.
    expect(light(at(5))).toBeLessThan(light(night));
  });
  it('draws the Atlas\'s indicator a gradient of its opportunities\' colours, flowing slowly, on the bar alone', () => {
    // The engine says the tones of an act that is several opportunities at once, in precedence; one is a tone alone.
    expect(Indicator.of({ aspects: ['knowledge', 'danger'] })).toMatchObject({ tone: 'red', tones: ['red', 'blue'] });
    expect(Indicator.of({ aspects: ['knowledge'] }).tones).toBeUndefined();
    const html = renderToStaticMarkup(createElement(ZxRows.Row, { row: { id: 'r', label: 'Ask the warden', go: () => undefined,
      tone: 'red', tones: ['red', 'blue'] }, n: 1, lit: false, armed: false, onLight: () => undefined }));
    const bar = /<i class="row-mark zx-bar tone-red tones"[^>]*style="background:([^"]*)"/.exec(html)?.[1] ?? '';
    expect(bar).toContain('linear-gradient(to bottom, var(--zx-tone-red), var(--zx-tone-blue), var(--zx-tone-red))');
    // Never on words: the words carry no style of their own.
    expect(html).toMatch(/<span class="zx-words">Ask the warden<\/span>/);
    // Slow: a round of twelve seconds and more, in sixty steps; it starts where it stands (and stays there under
    // reduced motion: ZxRows.useFlow begins no clock).
    expect(ZxRows.flows).toBeGreaterThanOrEqual(10_000);
    expect(ZxRows.flows / ZxRows.steps).toBeGreaterThanOrEqual(150);
    expect(ZxRows.gradient(['red', 'blue'], 0).background).toContain(' 0 0% / 100% 400%');
    // The sheet still draws no gradient and animates nothing: the exceptions are the canvas's and the bar's alone.
    expect(css).not.toMatch(/gradient\(|@keyframes|animation:/);
    expect(css).toMatch(/three exceptions/);
  });
});
