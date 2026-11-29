import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SkyDrift } from '../../../web/reader/creation/sky-drift';
import { Observatory } from '../../../web/reader/creation/observatory';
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
  it('drifts for a second and a half and a little more, eased in and out, never overshooting', () => {
    expect(SkyDrift.ms).toBeGreaterThanOrEqual(1200);
    expect(SkyDrift.ms).toBeLessThanOrEqual(2000);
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
    const moving = ['.obs-lens', '.obs-mid, .obs-ring, .obs-band', '.obs-far', '.observatory.zoomed .obs-sign:not(.lit)'];
    const drift = /transition: (transform|opacity) var\(--sky-drift, 1600ms\) var\(--sky-ease, ease-in-out\)/;
    for (const selector of moving) {
      expect([selector, rule(selector)]).toEqual([selector, expect.stringMatching(drift)]);
    }
    // No transform between viewports quicker than the drift (the lens had been 480 ms, eased out).
    expect(css).not.toMatch(/\.obs-lens[^{]*\{[^}]*transition: transform \d+ms/);
    // The sky sets the drift for its stylesheet, from the one constant.
    const signs = Creation.catalog().signs;
    const html = renderToStaticMarkup(createElement(Observatory.View, { signs, focus: signs[0]!.id, whole: true,
      onFocus: () => undefined, onChoose: () => undefined }));
    expect(html).toContain(`--sky-drift:${SkyDrift.ms}ms;--sky-ease:${SkyDrift.curve}`);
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
  it('cross-fades one who asks for less motion, the view going out and coming back changed, nothing sliding', () => {
    const still = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce) {\n  .obs-ring'));
    expect(still).toMatch(/\.obs-lens, \.observatory\.zoomed \.obs-sign \{ transition: none; \}/);
    expect(still).toMatch(
      /\.observatory > :is\(\.obs-canvas, svg\) \{ transition: opacity var\(--sky-fade, 220ms\) linear; \}/);
    expect(still).toMatch(/\.observatory\.dipping > :is\(\.obs-canvas, svg\) \{ opacity: 0; \}/);
    expect(SkyDrift.fade).toBeLessThanOrEqual(300);
  });
});
