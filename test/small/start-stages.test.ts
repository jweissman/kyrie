import { describe, expect, test } from 'bun:test';
import { WalkTimings } from '../../scripts/quality/walk-timings';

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
