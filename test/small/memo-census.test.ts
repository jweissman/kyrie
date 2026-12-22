import { describe, expect, it } from 'bun:test';
import { MemoCensus } from '../../scripts/memo-census';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The memos kept outside the caches' registry (OR-7971): each layer's count may only fall, a fall written back
// (`bun scripts/memo-census.ts --write`) so that the count holds the gain.
describe('the memos kept outside the caches\' registry, by layer', () => {
  const kept = Ratchets.group('memo-census'), now = MemoCensus.count();
  it('gain none', () => {
    expect(Object.entries(now).filter(([k, n]) => n > (kept[k] ?? 0)).map(([k, n]) => `${k}: ${n} (was ${kept[k] ?? 0})`))
      .toEqual([]);
  });
});
