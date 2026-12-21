import { ChangeCost } from '../../scripts/health/change-cost';
import { describe, expect, it } from 'bun:test';
import { HealthPace, type PaceRow } from '../../scripts/health/pace';

// The project's pace, outside the score (the owner, 30 November: "rates of ticket discovery and closure … velocity as
// measured by time a new bug enters to when it's closed"): rates and days, read from the registers and git.
describe('the health meter\'s pace', () => {
  it('reads a row\'s closing from its status', () => {
    expect(HealthPace.closedOn('open (20 Nov) · **closed (29 Nov, perf-1129):** held', '2026-11-30')).toBe('2026-11-29');
    expect(HealthPace.closedOn('open (20 Nov)', '2026-11-30')).toBeNull();
  });
  it('counts the week\'s filings and closings, the days to close and the age of what is open, by priority', () => {
    const row = (id: string, pri: string, filed: string, closed: string | null): PaceRow =>
      ({ id, pri, filed, closed, open: closed === null });
    const pace = HealthPace.of([row('A-1', 'P1', '2026-11-28', '2026-11-30'), row('A-2', 'P1', '2026-11-10', '2026-11-29'),
      row('A-3', 'P1', '2026-11-20', null), row('A-4', 'P2', '2026-10-01', '2026-10-02')], '2026-11-30', 6.1);
    expect(pace.week).toEqual({ filed: 1, closed: 2, net: -1 });
    expect(pace.close).toEqual([{ pri: 'P1', n: 2, median: 19, longest: 19 }]);
    expect(pace.open).toEqual([{ pri: 'P1', n: 1, median: 10, longest: 10 }]);
    expect(HealthPace.said(pace).at(-1)).toContain('6.1 minutes');
  });
});

describe('the cost of editing content', () => {
  it('separates new proof, edits to pins and mixed changes, keeping zero-cost changes in the sample', () => {
    const edits = ChangeCost.edits(`@a
M\tdata/door.scene
A\ttest/small/door.test.ts
@b
M\tdata/a.kyr
M\tdata/b.kyrt
M\ttest/gold.pin.test.ts
D\ttest/old.test.ts
@c
M\tdata/a.json
M\tsrc/world.ts
M\ttest/changed.test.ts
@d
M\ttest/alone.test.ts`);
    expect(edits).toEqual([
      { sha: 'a', changed: 0, pins: 0, added: 1, mixed: false },
      { sha: 'b', changed: 2, pins: 1, added: 0, mixed: false },
      { sha: 'c', changed: 1, pins: 0, added: 0, mixed: true },
    ]);
    expect(ChangeCost.said(edits)).toContain('2 existing specs (including 1 pin) edited across 2 content commits, peak 2');
    expect(ChangeCost.said([])).toBeUndefined();
  });
});
