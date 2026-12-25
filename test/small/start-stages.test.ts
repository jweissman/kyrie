import { describe, expect, test } from 'bun:test';
import { WalkTimings } from '../../scripts/quality/walk-timings';
import { QualityBaseline } from '../../scripts/quality/baseline';

// OR-7711: the start's headline in the experience gate carries its stages beside it (Costs' tally within the start:
// the country drawn, the campaign composed, its installs, their binding), the largest first as they are named.
describe('the start broken down beside its headline', () => {
  test('names each stage the start spent, with its milliseconds', () => {
    const cost = (ms: number) => ({ n: 1, ms, bytes: 0, ids: [] });
    const read = (WalkTimings as unknown as Record<'started', (...a: unknown[]) => Record<'start', { note: string }>>)
      .started(3200, [{ ms: 170 }], { world: cost(760), campaign: cost(1880), install: cost(860), bind: cost(7) });
    expect(read.start.note).toContain('world 760 · campaign 1880 · install 860 · bind 7');
  });
});
// OR-8108: the page's journey leg had read 0 ms over 0 legs and held. No leg walked is not measured.
describe('the page\'s journey leg', () => {
  test('reads its median and its slowest twentieth over the legs it walked', () => {
    const read = WalkTimings.paged([30.04, 10, 50, 20, 40]);
    expect(read.page).toEqual({ value: 30, note: 'over 5 of the page\'s legs' });
    expect(read.page95).toEqual({ value: 40, note: 'the slowest 50 ms' });
  });
  test('is not measured where the walk took no leg, never 0 ms', () => {
    const read = WalkTimings.paged([]);
    expect(read.page.value).toBeNull();
    expect(read.page95.value).toBeNull();
    expect(read.page.note).toContain('not measured');
    // And so no baseline is kept of it, where 0 ms would have been kept as one that any later leg failed.
    const kept = { page: 41.4, page95: 152.4 }, values = { page: read.page.value, page95: read.page95.value };
    expect(QualityBaseline.improvements('local', kept, values)).toEqual({});
    expect(Object.keys(QualityBaseline.improvements('local', kept, { page: 0, page95: 0 })))
      .toEqual(['quality.local.page', 'quality.local.page95']);
  });
});
