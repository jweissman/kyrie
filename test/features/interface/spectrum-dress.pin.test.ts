import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxFilter, type ZxScreen } from '../../../web/reader/spectrum/zx-filter';
import { ZxTone } from '../../../web/reader/spectrum/zx-tone';
import { ZxRows } from '../../../web/reader/spectrum/zx-rows';
import { Indicator } from '../../../src/presentation/indicator';
import { Atmospheres } from '../../../src/presentation/atmosphere';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's dress and its three
// exceptions (the owner, 1 December): nothing a Spectrum could not draw (spectrum-frame.pin), but
// - 24-bit colour for the paintings and the weather alone ("willing to allow 24-bit colour for this alone"): a
//   painting keeps its own colours for each cell's ink and paper (ZxScreen.tone), and the weather is drawn on them;
// - 8-bit, sparingly, for a smooth change alone ("8-bit color sparing just for smooth color interpolation"): the way
//   from day to night in 256 steps, each cell's colours carried toward moonlight and keeping their hue, so that night
//   is moody and never everything one blue;
// - the Atlas's indicator a gradient of its opportunities' colours, even a flowing one ("allowed to be a gradient,
//   even a flowing one, on every platform"): on the bar alone, never on words, slowly, still under reduced motion.
const css = readFileSync('web/reader/spectrum.css', 'utf8');
class Painted {
  // A painting of 4×3 cells: a warm left half, a cool right half, each cell a light and a dark of its own colour.
  static screen(): ZxScreen {
    const cols = 4, rows = 3, width = cols * 8, height = rows * 8, rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const o = (y * width + x) * 4, warm = x < width / 2, light = (x + y) % 2 ? 1 : 0.55;
        rgba.set([(warm ? 200 : 60) * light, (warm ? 120 : 140) * light, (warm ? 60 : 200) * light, 255], o);
      }
    }
    return ZxFilter.screen(rgba, { width, height, tone: true });
  }
  static hue(tone: Uint8Array, at: number): number { return tone[at]! - tone[at + 2]!; }
}

describe('Interface › The Spectrum\'s dress and its three exceptions', () => {
  it('keeps a painting\'s own colours for each cell, and only the painting asks for them', () => {
    const s = Painted.screen();
    expect(s.tone).toHaveLength(s.cells.length * 6);
    // Its own colours: the warm half warm, the cool half cool, never the palette's eight.
    expect(Painted.hue(s.tone!, 0)).toBeGreaterThan(40);
    expect(Painted.hue(s.tone!, 3 * 6)).toBeLessThan(-40);
    const rgba = ZxFilter.rgba(s), palette = new Set([0, ZxFilter.normal, ZxFilter.bright]);
    expect([...rgba].some((v, i) => i % 4 !== 3 && !palette.has(v))).toBe(true);
    // Every pixel one of its cell's two (the machine's structure kept).
    const twice = new Set<string>();
    for (let k = 0; k < s.cells.length; k++) {
      twice.add(`${s.tone![k * 6]},${s.tone![k * 6 + 1]},${s.tone![k * 6 + 2]}`);
    }
    expect(twice.size).toBeGreaterThan(1);
    // Asked only where a painting is filtered for the page (and the filter's own screen without it is the palette's).
    expect(ZxFilter.screen(new Uint8ClampedArray(64 * 4).fill(128), { width: 8, height: 8 }).tone).toBeUndefined();
    const asking = [...new Glob('web/reader/**/*.{ts,tsx}').scanSync('.')]
      .filter(f => /tone: true/.test(readFileSync(f, 'utf8')));
    expect(asking).toEqual(['web/reader/spectrum/zx-painting.tsx']);
  });
  it('carries the night in 8-bit steps, each colour keeping its hue, moody and never one blue', () => {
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
    // Darker the further into the night, the warm still warmer than the cool, nothing gone to one colour.
    const light = (t: Uint8Array) => t.reduce((n, v) => n + v, 0);
    expect(light(at(3))).toBeLessThan(light(at(1)));
    expect(light(at(1))).toBeLessThan(light(at(0)));
    const night = at(Atmospheres.dark.night);
    expect(Painted.hue(night, 0)).toBeGreaterThan(Painted.hue(night, 3 * 6));
    const colours = Array.from({ length: night.length / 3 }, (_, i) => night.subarray(i * 3, i * 3 + 3).join());
    expect(new Set(colours).size).toBeGreaterThan(2);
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
