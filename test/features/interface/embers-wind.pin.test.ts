import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { EmberField } from '../../../web/reader/ember-field';

// Feature pins: see test/features/choice/consequence.pin.test.ts. The title's embers blow in the wind (the owner, 27
// November: "Why isn't title just a little more interesting? Maybe the embers could blow in the wind?"; OR-1803): each
// spark is carried in a slow wind that rises into a gust and falls away, reaching it a little later the further right
// it stands, so that a gust is seen to cross the dark; the nearer sparks carried further. A force on the particles
// (EmberField, OR-2224), never a decorative animation of its own, and one who asks for less motion is shown none of it.
const frame = readFileSync('web/reader/frame.css', 'utf8');

describe('Interface › The title\'s embers in the wind', () => {
  it('blows by one cycle of breath, gust and lull that crosses the dark from the left', () => {
    const field = new EmberField();
    field.size(1000, 800);
    // Over one cycle, the wind at the left and at the right: each rises to its gust and falls away, the right later.
    const peak = (x: number) => {
      let best = 0, when = 0;
      for (let t = 0; t < EmberField.cycle; t += 0.05) {
        field.t = t;
        const w = field.wind(x);
        if (w > best) { [best, when] = [w, t]; }
      }
      return { best, when };
    };
    const left = peak(0), right = peak(1000);
    expect(left.best).toBeCloseTo(right.best, 0);
    expect(right.when - left.when).toBeCloseTo(EmberField.crossing, 0);
    // And a lull: at the cycle's turn the air is still.
    field.t = 0;
    expect(field.wind(0)).toBeCloseTo(0, 5);
  });
  it('carries the near sparks further than the far, and none at all for less motion', () => {
    const drift = (z: number) => {
      const field = new EmberField(11);
      field.size(1000, 800);
      field.t = 2;
      const e = field.embers[0]!;
      Object.assign(e, { x: 100, y: 700, vx: 0, vy: 0, z, heat: 1, life: 99, age: 1, phase: 0, spark: false });
      for (let s = 0; s < 120; s++) { field.step(1 / 30); Object.assign(e, { y: 700, vy: 0 }); }
      return e.x - 100;
    };
    expect(drift(1)).toBeGreaterThan(drift(0) * 1.5);
    expect(frame).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.motes \{ display: none; \}/);
    expect(frame).not.toMatch(/@keyframes (gust|mote)\b/);
  });
});
