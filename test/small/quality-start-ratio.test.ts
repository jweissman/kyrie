import { describe, expect, it } from 'bun:test';
import { Quality } from '../../scripts/quality/quality';
import { SteadyReckoning } from '../../scripts/quality/steady-reckoning';

// The start read against a fixed reckoning, in the same job (OR-8672): over four nights the start rose 4,698 to 7,667
// ms on runners slower, and the ratio moves only where the start does. The reckoning is no part of the game: set over a
// rehearsed fight, a fight grown slower had read as a start made half (OR-7850).
describe('the start over a fixed reckoning', () => {
  it('holds where the runner alone is slower, and moves where the start is', () => {
    const ratio = (start: number, steady: number) => Quality.ratio({ value: start, note: '' }, steady).value;
    expect(ratio(4698, 40.7)).toBe(115);
    expect(ratio(4698 * 1.37, 40.7 * 1.37)).toBe(115);
    expect(ratio(4698 * 1.5, 40.7)).toBeGreaterThan(115 * 1.4);
  });
  it('reads none where the start is unread', () => {
    expect(Quality.ratio({ value: null, note: '' }, 40.7).value).toBeNull();
  });
  it('is of the same work every time, and asks nothing of the engine', async () => {
    expect(SteadyReckoning.worked()).toBe(SteadyReckoning.worked());
    expect(await Bun.file('scripts/quality/steady-reckoning.ts').text()).not.toMatch(/^import /m);
  });
});
