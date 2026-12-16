import { describe, expect, test } from 'bun:test';
import { LintChanged } from '../../scripts/lint-changed.ts';

// The inner loop's lint takes the files changed against origin/main (OR-9508), and the whole tree where a change can
// move a verdict on a file that did not change; CI lints the tree on every push.
describe('the inner loop lints what changed (OR-9508)', () => {
  test('the changed sources alone, once each, sorted; prose, data and the ignored folders left out', () => {
    const evidence = 'doc/history/missions/15/independent-audit-2026-10-25/evidence/fiction.ts';
    expect(LintChanged.choose(['src/b.ts', evidence, 'data/a.kyr', 'web/reader/c.tsx', 'src/b.ts', 'README.md',
      'scripts/d.mjs', 'out/e.js'])).toEqual(['scripts/d.mjs', 'src/b.ts', 'web/reader/c.tsx']);
  });

  test('nothing changed lints nothing', () => {
    expect(LintChanged.choose([])).toEqual([]);
  });

  test('the rules, a tsconfig or the dependencies changed lint the whole tree', () => {
    for (const f of ['eslint.config.mts', 'tsconfig.json', 'web/tsconfig.json', 'bun.lock']) {
      expect(LintChanged.choose(['src/a.ts', f])).toBe('all');
    }
  });

  test('no origin/main to compare with lints the whole tree', () => {
    expect(LintChanged.choose(null)).toBe('all');
  });
});
