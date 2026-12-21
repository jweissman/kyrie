import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { AdventureBound, type Baseline } from '../../scripts/adventure-bound';

// The spec files in test/ bound to one adventure only fall
// (doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28), "Specs that
// belong to their adventure"): an adventure's specs are written in its own folder (data/adventures/<id>/specs, run by
// test/adventures.test.ts), and a bound spec moved there lowers the baseline (bun scripts/adventure-bound.ts --write).
describe('the spec files in test/ bound to an adventure', () => {
  it('are no more than the baseline', () => {
    const kept = JSON.parse(readFileSync(AdventureBound.baseline, 'utf8')) as Baseline, now = AdventureBound.count();
    const grown = Object.entries(now.by).filter(([id, n]) => n > (kept.by[id] ?? 0)).map(([id, n]) => `${id}: ${n}`);
    expect(grown).toEqual([]);
    expect(now.count).toBeLessThanOrEqual(kept.count);
  });
});
