import { describe, expect, it } from 'bun:test';
import { EmberField } from '../../../web/reader/ember-field';

// Feature pins: see test/features/choice/consequence.pin.test.ts. The embers varied (the owner, 2 December: "The embers
// are promising … We should consider enhancing and varying that treatment"; OR-7192): the fire below is no even line.
// Its heart wanders along the foot of the dark over a minute or two, most sparks born about it; and now and then a log
// settles and a few sparks go up together from one place. Still embers on darkness: no new light, every spark coming up
// out of the dark as any does, never more than three streaks at once, and the same field from the same seed.
const lit = (seed?: number) => { const f = new EmberField(seed); f.size(1280, 800); f.warm(); return f; };
describe('Interface › The embers varied', () => {
  it('lets the fire\'s heart wander slowly along the foot of the dark, the sparks born about it', () => {
    const f = lit(), seen: number[] = [];
    for (let s = 0; s < 30 * 180; s++) { f.step(1 / 30); if (s % 30 === 0) { seen.push(f.hearth()); } }
    expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(0.3);
    expect(Math.max(...seen)).toBeLessThanOrEqual(0.8); expect(Math.min(...seen)).toBeGreaterThanOrEqual(0.2);
    // Slowly: never more than three hundredths of the width in a second.
    expect(Math.max(...seen.slice(1).map((h, i) => Math.abs(h - seen[i]!)))).toBeLessThan(0.03);
  });
  it('sends a few sparks up together now and then, from one place, coming up out of the dark', () => {
    const f = lit();
    let plumes = 0, most = 0;
    for (let s = 0; s < 30 * 120; s++) {
      const before = new Set(f.embers.filter(e => e.plume));
      f.step(1 / 30);
      const fresh = f.embers.filter(e => e.plume && !before.has(e));
      if (fresh.length >= EmberField.plumed[0]) {
        plumes++;
        const xs = fresh.map(e => e.x);
        expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(20);
        expect(fresh.every(e => e.y > 760)).toBe(true);
        expect(fresh.every(e => f.light(e) < 0.2)).toBe(true);
      }
      most = Math.max(most, f.embers.filter(e => e.spark).length);
    }
    expect(plumes).toBeGreaterThanOrEqual(3); expect(plumes).toBeLessThanOrEqual(8);
    expect(most).toBeLessThanOrEqual(3);
  });
  it('is the same field from the same seed', () => {
    const a = lit(11), b = lit(11);
    for (let s = 0; s < 300; s++) { a.step(1 / 30); b.step(1 / 30); }
    expect(a.embers.map(e => [e.x, e.y])).toEqual(b.embers.map(e => [e.x, e.y]));
  });
});
