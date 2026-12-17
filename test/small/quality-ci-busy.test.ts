import { describe, expect, it } from 'bun:test';
import { Quality } from '../../scripts/quality/quality';

// Main's CI on a push read by the time its jobs ran (the union of their spans), never by the time a job waited for a
// runner: run 50102484256 read 11.2 minutes from its start to its end, its longest job three.
describe("main's CI by its jobs' running time", () => {
  it('counts overlapping jobs once and a gap where none ran not at all', () => {
    expect(Quality.busy([[0, 10], [5, 15], [3, 4], [20, 25], [24, 30]])).toBe(25);
    expect(Quality.busy([[0, 3], [8, 11]])).toBe(6);
    expect(Quality.busy([[5, 5], [7, 2]])).toBe(0);
  });
});
