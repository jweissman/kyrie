import { describe, expect, it } from 'bun:test';
import { PresenterReads } from '../../scripts/presenter-reads';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The Presenter reads the Campaign through one versioned reading (CampaignReading), never by a pass of its own over the
// world's truth (OR-8671; asks/2026-12-16-two-kernels.md (archived: docs-decisions-2026-12-28)): the files of
// src/presentation that import the Campaign, and the world's queries they make by hand, may only fall, and a fall is
// written back (`bun scripts/ratchets.ts update`).
describe('the Presenter\'s direct reads of the Campaign', () => {
  const kept = Ratchets.group('presenter-reads');
  const now = PresenterReads.count();
  it('gain none', () => {
    expect(now.imports).toBeLessThanOrEqual(kept.imports ?? 0);
    expect(now.queries).toBeLessThanOrEqual(kept.queries ?? 0);
  });
  it('keep no count above what is read, where reads fell', () => {
    expect(kept.imports).toBe(now.imports);
    expect(kept.queries).toBe(now.queries);
  });
  it('are read from the source: an import of the Campaign and a world queried by hand, the asker not counted', () => {
    expect(PresenterReads.imports.test("import { Campaign } from '../campaign/campaign';")).toBe(true);
    expect('x = world.related(\'at\'); campaign.holds(y)'.match(PresenterReads.queries)?.length).toBe(2);
    expect(PresenterReads.list().some(r => r.file === PresenterReads.asker)).toBe(false);
  });
});
