import { describe, expect, it } from 'bun:test';
import { join } from 'node:path';
import { WorkStatus } from '../../scripts/health/status';

// Where the work stands (the owner, 4 December): doc/NEWS.md, and above it what is left to burn down, counted from the
// tree, never written by hand.
const root = join(import.meta.dir, '../..');
describe('where the work stands', () => {
  it('counts the sprint\'s rows by their last cell, closed or not yet', () => {
    const table = ['| Row | Direction | Kind | Acceptance | Owner | State |', '|---|---|---|---|---|---|',
      '| OR-1 | 1 | P0 | a | b | closed (3 Dec) |', '| OR-2 | 1 | P1 | a | b | open |',
      '| quests-1203 | 1 | P0 | a | b | built, gated, in the landing queue |'].join('\n');
    expect(WorkStatus.rows(table)).toEqual({ closed: 1, open: 2 });
  });
  it('says what is left to burn down, from the readings and the sprint', () => {
    const burn = WorkStatus.burn(root);
    expect(burn).toMatch(/^To burn down: (\d+ of \d+ exit conditions unmet|the exit not read) · /);
    expect(burn).toMatch(/ · \d+ of \d+ sprint rows open · readiness for M22-beta's exit (\d+|not read)\.$/);
  });
});
