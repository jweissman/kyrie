import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HealthPage } from '../../scripts/health/page';
import { StatusBlock } from '../../scripts/health/status-block';

// doc/STATUS.md says where things stand without going stale (OR-2054; the seventh review, 28 November: it still dated
// itself 23 November and counted 1,123 rows where the generated view read about 1,848): it states when it was last
// reconciled, and repeats no count by hand. Its head is generated (the owner and an external review, 2 December: the
// status, the exit report and the health view counted different revisions; "make one current product verdict
// impossible to miss"): the verdict first, from health.json, at the one revision the nightly read.
describe('the status page', () => {
  const root = join(import.meta.dir, '../..');
  const page = readFileSync(join(root, 'doc/STATUS.md'), 'utf8');
  it('says when it was last reconciled', () => {
    expect(page).toMatch(/\*\*Last reconciled: \d{1,2} [A-Z][a-z]+ \d{4}\.\*\*/);
  });
  it('repeats no count by hand: every number is in its generated head', () => {
    const counts = /\b\d[\d,]*\s+(rows?|live|defects?|bugs?|P[01]s?|scenarios?|ms|CI-minutes|files)\b/g;
    expect(page.replace(StatusBlock.kept(page), '').match(counts) ?? []).toEqual([]);
  });
  it('leads with the product verdict, generated from health.json as it is kept', () => {
    const kept = StatusBlock.kept(page), doc = HealthPage.read(root);
    expect(kept).not.toBe('');
    expect(doc).not.toBeNull();
    expect(kept).toBe(StatusBlock.render(doc!));
    expect(page.indexOf(kept)).toBeLessThan(page.indexOf('## The mission'));
    expect(kept.indexOf('fifth expedition')).toBeLessThan(kept.indexOf('Is play trustworthy?'));
  });
});
