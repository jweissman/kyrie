import { describe, expect, it } from 'bun:test';
import { Quality } from '../../scripts/quality/quality';

// Main's CI on a push read by its longest job, never by the time its jobs waited for a runner behind other branches'
// runs, nor by how they came to be spread out for it: the same jobs read the same side by side and one after another.
describe("main's CI by its longest job", () => {
  const minutes = (at: number, long: number) => ({ startedAt: new Date(at * 60_000).toISOString(),
    completedAt: new Date((at + long) * 60_000).toISOString() });
  it('reads the same whether its jobs ran together or one after another', () => {
    expect(Quality.longest([minutes(0, 2), minutes(0, 3), minutes(1, 1)])).toBe(3);
    expect(Quality.longest([minutes(0, 2), minutes(6, 3), minutes(12, 1)])).toBe(3);
  });
});
