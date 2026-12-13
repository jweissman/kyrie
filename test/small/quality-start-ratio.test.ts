import { describe, expect, it } from 'bun:test';
import { Quality } from '../../scripts/quality/quality';

// The start read against a reckoning it does not touch, in the same job (OR-8672): over four nights the start rose
// 4,698 to 7,667 ms while the rehearsed fight beside it rose 4.07 to 5.59 ms, a runner slower and not a start; the
// ratio moves only where the start does.
describe('the start over the rehearsed fight', () => {
  it('holds where the runner alone is slower, and moves where the start is', () => {
    const ratio = (start: number, fight: number) => Quality.ratio({ value: start, note: '' }, { value: fight, note: '' }).value;
    expect(ratio(4698, 4.07)).toBe(1154);
    expect(ratio(4698 * 1.37, 4.07 * 1.37)).toBe(1154);
    expect(ratio(4698 * 1.5, 4.07)).toBeGreaterThan(1154 * 1.4);
  });
  it('reads none where either is unread', () => {
    expect(Quality.ratio({ value: null, note: '' }, { value: 4.07, note: '' }).value).toBeNull();
  });
});
