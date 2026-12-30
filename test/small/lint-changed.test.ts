import { describe, expect, test } from 'bun:test';
import { LintChanged } from '../../scripts/lint-changed.ts';

// The inner loop's lint takes the files changed against origin/main (OR-9508), and the whole tree where a change can
// move a verdict on a file that did not change; CI lints the tree on every push.
describe('the inner loop lints what changed (OR-9508)', () => {
  test('the changed sources alone, once each, sorted; prose, data and the ignored folders left out', () => {
    const evidence = ['doc', 'evidence', 'fiction.ts'].join('/');
    expect(LintChanged.choose(['src/b.ts', evidence, 'data/a.kyr', 'web/reader/c.tsx', 'src/b.ts', 'README.md',
      'scripts/d.mjs', 'out/e.js'])).toEqual(['scripts/d.mjs', 'src/b.ts', 'web/reader/c.tsx']);
  });

  // What the one typed rule is told of a file's types comes of that file's imports, whatever else the tree holds
  // (OR-13821). Over 710 files, every ninth, seventeen with breaches of it written in, the two lints said the same.
  test('its types are read of the changed files and what they import, with what the tree declares of texts', () => {
    expect(LintChanged.programOf(['src/b.ts'])).toMatchObject({ include: [], files: ['../../../src/b.ts',
      '../../../src/types-eslint-plugin-no-comments.d.ts', '../../../packages/kyr-lang/src/ohm.d.ts'] });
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
