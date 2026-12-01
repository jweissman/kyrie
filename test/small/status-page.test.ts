import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// doc/STATUS.md says where things stand without going stale (OR-2054; the seventh review, 28 November: it still dated
// itself 23 November and counted 1,123 rows where the generated view read about 1,848): it states when it was last
// reconciled, and repeats no count of rows, defects or milliseconds, linking the generated views that say them.
describe('the status page', () => {
  const page = readFileSync(join(import.meta.dir, '../../doc/STATUS.md'), 'utf8');
  it('says when it was last reconciled', () => {
    expect(page).toMatch(/\*\*Last reconciled: \d{1,2} [A-Z][a-z]+ \d{4}\.\*\*/);
  });
  it('repeats no count the generated views say', () => {
    const counts = /\b\d[\d,]*\s+(rows?|live|defects?|bugs?|P[01]s?|scenarios?|ms|CI-minutes|files)\b/g;
    expect(page.match(counts) ?? []).toEqual([]);
  });
});
