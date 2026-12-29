import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EmberField, type Ember } from '../../../web/reader/ember-field';
import { Backdrop } from '../../../web/reader/embers';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Depth, not flatness (the owner, 28 November, evening,
// OR-2224: "we really don't need the periodic background highlightings ... I'd rather there were a much more
// convincing particle sim of the embers already there than a completely separate decorative lighting scheme"): the
// dark behind them caught in no bands of light (one still light from below, at most), and the embers a field of
// particles: heat that rises and cools, pale warm white to the night's blue-white and out; near and far, the near
// larger and quicker; now and then a spark thrown up fast; cheap (and drawn only while seen: embers-seen.pin).
const frame = readFileSync('web/reader/frame.css', 'utf8');
const rule = (selector: string) => [...ColourCensus.rules(frame)].find(r => r.selector === selector)?.body ?? '';
const lit = () => {
  const f = new EmberField();
  f.size(1280, 800); f.warm();
  return f;
};

describe('Interface › The embers, a field with depth', () => {
  // The embers on darkness and nothing else (the owner, 29 November, night: "just the embers on darkness I think is
  // fine, we don't need highlights as well"; AGENTS.md): no band, no light from below, no glow; a flat dark.
  it('draws the embers on a flat dark, with no light at all behind them', () => {
    const motes = rule('.motes');
    expect(motes).not.toMatch(/background|gradient|shadow|filter/);
    expect(motes).not.toMatch(/animation|transition|transform/);
    // The fire's on the title; in the sky they are let go into, the same sparks its stars (DR-533), the night behind.
    const hung = (kind: 'embers' | 'sky') => renderToStaticMarkup(createElement(Backdrop.View, { kind }));
    const drawn = (way: string) => `<div class="motes" aria-hidden="true" data-sparks="${way}"><canvas></canvas></div>`;
    expect(hung('embers')).toBe(drawn('fire'));
    expect(hung('sky')).toMatch(/^<div class="night"[^>]*><canvas class="obs-canvas"[^>]*><\/canvas><\/div>/);
    expect(hung('sky').endsWith(drawn('stars'))).toBe(true);
  });
  it('lets heat rise and cool: the hot quicker, each slowing, paling to blue-white and going out', () => {
    const f = lit(), e = f.embers[0]!;
    Object.assign(e, { x: 640, y: 790, vx: 0, vy: 0, z: 0.6, heat: 1, life: 12, age: 0, phase: 1, spark: false });
    const seen: { y: number; vy: number; heat: number }[] = [];
    for (let s = 0; s < 30 * 11; s++) {
      f.step(1 / 30);
      if (s % 30 === 29) { seen.push({ y: e.y, vy: e.vy, heat: e.heat }); }
    }
    // Slowly (OR-4853: the slower field kept): a spark of the middle depth goes up the better part of 150 px in its
    // eleven seconds, never the 250 and more it had (its tracks had crossed the title's rows twice a second).
    expect(seen.at(-1)!.y).toBeLessThan(790 - 140);
    expect(seen.at(-1)!.y).toBeGreaterThan(790 - 220);
    // Slower as it cools: its rise in the last seconds is less than at its height.
    const fastest = Math.min(...seen.map(s => s.vy));
    expect(seen.at(-1)!.vy).toBeGreaterThan(fastest * 0.75);
    expect(seen.map(s => s.heat)).toEqual([...seen.map(s => s.heat)].sort((a, b) => b - a));
    // Its colour from warm to cool, every step within grey's range (a spark, not a hue).
    expect(EmberField.colour(1)).toEqual(EmberField.hot);
    expect(EmberField.colour(0)).toEqual(EmberField.cool);
    for (let h = 0; h <= 1; h += 0.125) {
      expect(ColourCensus.greyless(`rgb(${EmberField.colour(h).join(', ')})`)).toBe(false);
    }
    expect(EmberField.colour(1)[0] - EmberField.colour(1)[2]).toBeGreaterThan(0);
    expect(EmberField.colour(0)[2] - EmberField.colour(0)[0]).toBeGreaterThan(0);
    // And its light goes with its heat: gone out, none.
    expect(f.light({ ...e, heat: 0 })).toBe(0);
    expect(f.light({ ...e, heat: 0.9, age: 5 })).toBeGreaterThan(f.light({ ...e, heat: 0.2, age: 5 }));
  });
  it('gives the dark depth: the near larger, brighter and quicker, most far; a few sparks thrown up fast', () => {
    const f = lit(), near = (e: Ember) => e.z > 0.6, far = (e: Ember) => e.z < 0.3;
    const mean = (es: Ember[], v: (e: Ember) => number) => es.reduce((t, e) => t + v(e), 0) / es.length;
    const embers = f.embers.filter(e => !e.spark);
    expect(embers.filter(far).length).toBeGreaterThan(embers.filter(near).length);
    const size = (es: Ember[]) => mean(es, EmberField.radius);
    expect(size(embers.filter(near))).toBeGreaterThan(2 * size(embers.filter(far)));
    const rise = (z: number) => {
      const g = new EmberField(3); g.size(1280, 800);
      const e = g.embers[0]!;
      Object.assign(e, { x: 640, y: 790, vx: 0, vy: 0, z, heat: 1, life: 99, age: 0, phase: 0, spark: false });
      for (let s = 0; s < 60; s++) { g.step(1 / 30); }
      return 790 - e.y;
    };
    expect(rise(1)).toBeGreaterThan(1.5 * rise(0));
    // Sparks: over a minute, some, never more than three at once, each short-lived and fast.
    let thrown = 0, most = 0;
    for (let s = 0; s < 30 * 60; s++) {
      f.step(1 / 30);
      const now = f.embers.filter(e => e.spark);
      most = Math.max(most, now.length); thrown += now.filter(e => e.age === 1 / 30).length;
      for (const e of now) { expect(e.life).toBeLessThan(1.5); }
    }
    expect(thrown).toBeGreaterThan(2);
    expect(most).toBeLessThanOrEqual(3);
    expect(f.embers.length).toBe(EmberField.count(1280, 800));
    expect(EmberField.count(390, 844)).toBeLessThan(EmberField.count(1280, 800));
  });
  it('is the same every time, and cheap: a minute of a desk\'s field stepped in well under a frame a second', () => {
    const a = lit(), b = lit();
    expect(a.embers.map(e => [e.x, e.y])).toEqual(b.embers.map(e => [e.x, e.y]));
    const at = performance.now();
    for (let s = 0; s < 60 * 60; s++) { a.step(1 / 60); }
    // 3,600 steps of ~90 sparks: about 0.01 ms a step here; the budget is a hundredth of a 16 ms frame on average.
    expect((performance.now() - at) / 3600).toBeLessThan(0.16);
  });
});
