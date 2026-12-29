import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SkyDrift } from '../../../web/reader/creation/sky-drift';
import { NightSky } from '../../../web/reader/instrument/night-sky';
import { Observatory } from '../../../web/reader/creation/observatory';
import { SkyLens } from '../../../web/reader/creation/sky-lens';
import { SkyCanvas } from '../../../web/reader/creation/sky-canvas';
import { Creation } from '../../../web/engine/creation';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The sky floats (the owner's play, 29
// November: "The sky is still too jerky/fast as an instrument; it should pleasantly float you between constellations,
// not whip you between viewports"; OR-2511): every move between the signs is one slow drift, a second and a half and a
// little more, eased in and out with no overshoot; the lens, the ring's layers, the far field of the canvas and a turn
// settling all take it; one who asks for less motion is cross-faded, never moved. The frame sequence it makes in a
// browser is test/sky-drift-browser's.
const css = readFileSync('web/reader/creation.css', 'utf8');
const sheet = [...ColourCensus.rules(css)];
const rule = (selector: string) => sheet.filter(r => r.selector === selector).map(r => r.body).join(';');
// A cubic-bezier's progress at time x (its control points (a, b) and (c, d)), by bisection on its x.
const bezier = (curve: string, x: number) => {
  const [a, b, c, d] = /cubic-bezier\(([^)]+)\)/.exec(curve)![1]!.split(',').map(Number) as [number, number, number, number];
  const at = (t: number, p: number, q: number) => 3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t ** 2 * q + t ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) { const t = (lo + hi) / 2; if (at(t, a, c) < x) { lo = t; } else { hi = t; } }
  return at((lo + hi) / 2, b, d);
};

describe('Interface › The sky floats', () => {
  it('drifts for two seconds and more, eased in and out, never overshooting', () => {
    // 2 to 3 seconds (the owner's play, 29 November, later: "still too fast"; OR-2517).
    expect(SkyDrift.ms).toBeGreaterThanOrEqual(2000);
    expect(SkyDrift.ms).toBeLessThanOrEqual(3000);
    const [, b, , d] = /cubic-bezier\(([^)]+)\)/.exec(SkyDrift.curve)![1]!.split(',').map(Number);
    expect([b, d].every(y => y! >= 0 && y! <= 1)).toBe(true);
    const k = Array.from({ length: 101 }, (_, i) => i / 100), p = k.map(x => SkyDrift.at(x));
    // From where it stood to where it goes, every frame a little further and never past it.
    expect([p[0], p[100]]).toEqual([0, 1]);
    expect(p.every((v, i) => i === 0 || v >= p[i - 1]!)).toBe(true);
    expect(p.every(v => v >= 0 && v <= 1)).toBe(true);
    // Eased in and out: slow at both ends, quickest in the middle, as the stylesheet's own curve is.
    expect(p[5]!).toBeLessThan(0.02);
    expect(p[95]!).toBeGreaterThan(0.98);
    expect(Math.abs(p[50]! - 0.5)).toBeLessThan(1e-9);
    for (const x of k) { expect(Math.abs(bezier(SkyDrift.curve, x) - SkyDrift.at(x))).toBeLessThan(0.02); }
  });
  it('takes the one drift for every move of the sky: the lens, the ring\'s layers, the signs falling back', () => {
    // The lens is the one camera the script drifts by the same time and ease, on the straight path (SkyLens, OR-7181):
    // no stylesheet transition of its own, which had eased its three transforms apart and swung the sign out of view.
    const moving = ['.obs-mid, .obs-ring, .obs-band', '.obs-far', '.observatory.zoomed .obs-sign:not(.lit)'];
    expect(rule('.obs-lens')).not.toMatch(/transition/);
    const lens = readFileSync('web/reader/creation/sky-lens.ts', 'utf8');
    expect([lens.includes('SkyDrift.ms'), lens.includes('SkyDrift.at(k)')]).toEqual([true, true]);
    // The stylesheet's time and curve are SkyDrift's own.
    const drift = new RegExp(`transition: (transform|opacity) ${SkyDrift.ms}ms ${SkyDrift.curve.replace(/[().]/g, '\\$&')}`);
    for (const selector of moving) {
      expect([selector, rule(selector)]).toEqual([selector, expect.stringMatching(drift)]);
    }
    // No transform between viewports quicker than the drift (the lens had been 480 ms, eased out).
    const quick = sheet.filter(r => /obs-(lens|mid|ring|band|far)/.test(r.selector))
      .flatMap(r => [...r.body.matchAll(/transition: transform (\d+)ms/g)].map(m => Number(m[1])))
      .filter(ms => ms !== SkyDrift.ms);
    expect(quick).toEqual([]);
  });
  it('draws a star as a star: a white-hot point and crisp fine points by its magnitude, no halo and no glow', () => {
    // The sky is the sky (OR-2517): its stars crisp marks by magnitude and colour, no halo and no glow; and drawn as
    // stars (DR-534): a white-hot point, with fine crisp points about the brighter, the faintest a point alone, their
    // colour a pale cast (no channel under half way to white).
    const signs = Creation.catalog().signs;
    const html = renderToStaticMarkup(createElement(Observatory.View, { signs, focus: signs[0]!.id, whole: true,
      onFocus: () => undefined, onChoose: () => undefined }));
    expect(html).toContain('class="obs-core"');
    expect(html).not.toMatch(/radialGradient|linearGradient|obs-halo|obs-rays|filter=|<animate/);
    const mark = /<g class="obs-star b(\d)"[^>]*style="color:rgb\(([\d,]+)\)"><g class="obs-core">(.*?)<\/g><\/g>/g;
    const marks = [...html.matchAll(mark)];
    expect(marks.length).toBe(signs.reduce((n, s) => n + s.stars.length, 0));
    for (const [, m, ink, drawn] of marks) {
      expect([m, (drawn!.match(/class="obs-glint"/g) ?? []).length]).toEqual([m, [0, 0, 1, 1, 2][Number(m)]!]);
      expect(drawn).toContain('class="obs-heart"');
      expect(Math.min(...ink!.split(',').map(Number))).toBeGreaterThanOrEqual(188);
    }
  });
  it('drifts the canvas\'s far field and a turn settling by the same time and ease, from wherever they stand', () => {
    const state = { from: 0, to: 0, since: 0, now: 0 };
    const at = (ms: number, target: number) => SkyDrift.toward(ms, state, target, false);
    expect(at(0, 100)).toBe(0);
    expect(at(SkyDrift.ms / 2, 100)).toBeCloseTo(50, 6);
    // Turned elsewhere halfway: from where it stands, not from where it began, and no jump.
    expect(at(SkyDrift.ms / 2 + 1, -100)).toBeCloseTo(50, 1);
    expect(at(SkyDrift.ms / 2 + 1 + SkyDrift.ms, -100)).toBe(-100);
    // At once for less motion (the observatory cross-fades it).
    expect(SkyDrift.toward(0, { from: 0, to: 0, since: 0, now: 0 }, 40, true)).toBe(40);
    const turn = readFileSync('web/reader/creation/sky-turn.tsx', 'utf8');
    expect(turn).toContain('SkyDrift.ms');
    expect(turn).toContain('SkyDrift.at(k)');
    expect(readFileSync('web/reader/creation/sky-canvas.tsx', 'utf8')).toContain('SkyDrift.toward(');
  });
  it('draws one night sky for every instrument that shows it: one catalogue, one projection, no glow', () => {
    const layers = NightSky.layers();
    expect(layers.map(l => l.depth)).toEqual([.08, .22, .5, .85]);
    // Many and faint far off, few and bright near; thicker along the galaxy's band; the same sky every time.
    expect(layers[0]!.stars.length).toBeGreaterThan(layers[3]!.stars.length * 100);
    expect(NightSky.layers()[0]!.stars[0]).toEqual(layers[0]!.stars[0]!);
    const f = NightSky.frame(1600, 1000, 1), s = layers[3]!.stars[0]!;
    expect(NightSky.at({ ...s, x: 700 }, 0, f)).toEqual([500, s.y, s.size]);
    const canvas = readFileSync('web/reader/creation/sky-canvas.tsx', 'utf8');
    expect(canvas).toContain('NightSky.layers()');
    expect(canvas).toContain('NightSky.at(');
    // The stars are drawn as discs and pixels: no sprite of a glow, no cross.
    expect(canvas).not.toMatch(/sprite\(s\.|createLinearGradient/);
  });
  it('cross-fades one who asks for less motion, the view going out and coming back changed, nothing sliding', () => {
    const still = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce) {\n  .obs-ring'));
    expect(still).toMatch(/\.obs-lens, \.observatory\.zoomed \.obs-sign, [^{]*\{ transition: none; \}/);
    expect(still).toMatch(
      /\.observatory > :is\(\.obs-canvas, svg\) \{ transition: opacity 220ms linear; \}/);
    expect(still).toMatch(/\.observatory\.dipping > :is\(\.obs-canvas, svg\) \{ opacity: 0; \}/);
    expect(SkyDrift.fade).toBeLessThanOrEqual(300);
  });
  it('goes from one sign drawn up to another drawn back and in again, the one it goes to always nearer its place', () => {
    // OR-7361: two signs a third of the ring apart, each drawn up at the anchor (800, 500) at the scale the page uses.
    const a = [800, 500] as const, k = 4.92, s0 = [470, 410] as const, s1 = [1290, 1110] as const;
    const c0 = SkyLens.at(s0, a, k), c1 = SkyLens.at(s1, a, k);
    const path = Array.from({ length: 101 }, (_, i) => SkyLens.path(c0, c1, i / 100, a));
    expect([path[0], path[100]]).toEqual([c0, c1]);
    // Drawn back on the way (the straight pan had kept the scale, the whole sky whipping by), never past the wheel.
    expect(Math.min(...path.map(c => c.k))).toBeLessThan(k / 2);
    expect(Math.min(...path.map(c => c.k))).toBeGreaterThan(1);
    // The sign going to, on the screen: always nearer its place than the frame before.
    const off = path.map(c => Math.hypot(c.k * s1[0] + c.x - a[0], c.k * s1[1] + c.y - a[1]));
    expect(off.every((d, i) => i === 0 || d <= off[i - 1]! + 1e-6)).toBe(true);
    // From the wheel (not drawn up) the straight path, as before.
    expect(SkyLens.path(SkyLens.whole, c1, .5, a)).toEqual(SkyLens.between(SkyLens.whole, c1, .5));
  });
  it('stands what is drawn of a sign at its anchor, not its field\'s middle', () => {
    // OR-7978: since the owner's play of 5 December a sign drawn up is centred on its stars and its name beneath them;
    // its field's middle, which its hit circle keeps, stands off the anchor by as much as a tenth of the field.
    const a = [800, 500] as const, k = 4.92, f = Observatory.field;
    const off = Creation.catalog().signs.map(sign => {
      const s = Observatory.centred(sign, 0), c = SkyLens.at(s, a, k), [mx, my] = Observatory.middle(0);
      const xs = sign.stars.map(t => mx + ((t[0] ?? .5) - .5) * f);
      const ys = sign.stars.map(t => my + ((t[1] ?? .5) - .5) * f);
      const foot = Math.max(...ys, my + Observatory.foot(sign) * f + Observatory.named);
      const drawn = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + foot) / 2];
      return [Math.hypot(c.k * drawn[0]! + c.x - a[0], c.k * drawn[1]! + c.y - a[1]),
        Math.hypot(c.k * mx + c.x - a[0], c.k * my + c.y - a[1]) / k];
    });
    expect(off.every(([d]) => d! < 1e-6)).toBe(true);
    expect(Math.max(...off.map(([, m]) => m!))).toBeGreaterThan(f / 20);
  });
  it('lays each depth of the sky as a strip drawn once, drawn again only past its margin', () => {
    // The owner's play, 5 December ("cheap/laggy"): the stars had been drawn afresh at every frame of a turn.
    const scale = NightSky.frame(1280, 800, 1).scale;
    const slides = NightSky.layers().map(l => NightSky.slide(l.depth, 0, 10));
    expect(SkyCanvas.shifts([], 0, 10, scale, 640).every(d => d.again)).toBe(true);
    // A frame later at rest, nothing has slid a whole pixel: the frame already drawn stands.
    expect(SkyCanvas.shifts(slides, 0, 10.016, scale, 640).map(d => d.shift)).toEqual([0, 0, 0, 0]);
    // A turn slides the strips, the near most, and draws none of them again within the margin.
    const turned = SkyCanvas.shifts(slides, 40, 10, scale, 640);
    expect(turned.some(d => d.again)).toBe(false);
    expect(Math.abs(turned[3]!.shift)).toBeGreaterThan(Math.abs(turned[0]!.shift));
    // Past its margin a strip is drawn again.
    expect(SkyCanvas.shifts(slides, 2000, 10, scale, 640)[3]!.again).toBe(true);
  });
});
