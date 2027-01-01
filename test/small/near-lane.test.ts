import { describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ChangedNames } from '../../scripts/changed-names';
import { NearLane, type Near } from '../../scripts/near-lane';

// A landing's own job (scripts/near-lane.ts, OR-14222). A file that gave every spell its reach broke thirty tests on
// 31 December with the push's every job green: the specs that said of a spell what it is name the spell, and no file.
describe('the specs that name what the data\'s change names', () => {
  const diff = `--- a/data/catalog/spell-ranges.json\n+++ b/data/catalog/spell-ranges.json\n@@ -0,0 +1,2 @@
+    "close": ["acid_splash", "shatter"],\n-  Person old_miller "the miller" at mill {\n unchanged "fireball"`;
  const names = ChangedNames.of(diff);
  it('are told of its ids on the lines that changed, in JSON and in Kyr', () => {
    expect([...names].sort()).toEqual(['acid_splash', 'close', 'old_miller', 'shatter']);
  });
  it('are those that say one, and not one that half the specs say', () => {
    const texts: Record<string, string> = { a: "company('mage', 'shatter')", b: 'go(t__gate,t__old_miller)',
      c: '// shatter, in a comment', d: "'fireball'", e: "'close'", f: "'close'", g: "'close'", h: "'close'" };
    expect(ChangedNames.namers(names, Object.keys(texts), (spec: string) => texts[spec]!)).toEqual(['a', 'b']);
    expect(ChangedNames.namers(new Set(), ['a'], () => "'shatter'")).toEqual([]);
  });
  it('are found of a spell by the spec that read it otherwise', () => {
    expect(ChangedNames.namers(names, ['test/small/sound-breaks.test.ts', 'test/small/near-lane.test.ts', 'test/acid-splash.test.ts']))
      .toContain('test/small/sound-breaks.test.ts');
  });
});
describe('a landing\'s own job', () => {
  const costs = { dear: 9000, named: 40, more: 50, late: 60, far: 1, near: 20, long: 447_188 };
  const { run, left } = NearLane.choose([{ why: 'changed', specs: ['dear'], until: 1 },
    { why: 'names what changed', specs: ['late', 'more', 'named', 'dear'], until: 0.5 },
    { why: 'near it', specs: ['far', 'near'], order: s => s === 'near' ? 1 : 2, until: 1 }], costs, 9200);
  const said = (of: readonly Near[]) => of.map(n => n.spec);
  it('runs what changed, then the cheapest that name it, then the nearest, and says what it leaves', () => {
    expect([said(run), said(left)]).toEqual([['dear', 'near', 'far'], ['named', 'more', 'late']]);
    const more = NearLane.choose([{ why: 'names what changed', specs: ['late', 'more', 'named'], until: 0.5 },
      { why: 'near it', specs: ['far', 'near', 'late'], order: s => s === 'near' ? 1 : 2, until: 1 }], costs, 200);
    expect([said(more.run), said(more.left)]).toEqual([['named', 'more', 'near', 'far'], ['late']]);
    expect(NearLane.told(more.run)).toBe('2 names what changed (0 s), 2 near it (0 s)');
    expect(NearLane.told([])).toBe('none');
  });
  // the-town-leads-on, 447 s, was all that six landings' jobs of 1 January had time for.
  it('leaves a changed one of over a minute to who changed it, and half its time at least to the others', () => {
    const of = (changed: string[]) => NearLane.choose([{ why: 'changed', specs: changed, until: 1 },
      { why: 'near it', specs: ['near', 'late'], until: 1 }], costs, 160);
    expect([said(of(['long']).run), said(of(['long']).left)]).toEqual([['near', 'late'], ['long']]);
    expect([said(of(['dear']).run), said(of(['dear']).left)]).toEqual([['dear', 'near', 'late'], []]);
  });
  it('believes of a report the files that failed, and where there is none, all it was given', () => {
    expect(NearLane.reds('no-such-report.xml', ['a', 'b'])).toEqual(['a', 'b']);
  });
  // test/lookbook.test.ts read a file that nothing had made: seventy specs beside it were run again for nothing.
  it('believes of a file that threw as it was loaded what the process said of it, which its report leaves out', () => {
    const report = join(mkdtempSync(join(tmpdir(), 'kyrie-near-')), 'r.xml');
    writeFileSync(report, '<testsuite name="a" file="a" tests="1" failures="0" />');
    const said = (head: string) => `a:\n(pass) a\n\n${head}b:\n\n# Unhandled error between tests\n-----\n`;
    for (const head of ['', '::group::']) { expect(NearLane.reds(report, ['a', 'b'], said(head))).toEqual(['b']); }
    expect(NearLane.reds(report, ['a', 'b'])).toEqual(['a', 'b']);
  });
  it('is asked after what its push came upon, beside the push\'s three', () => {
    const job = readFileSync('.github/workflows/ci.yml', 'utf8').split('\n  near:\n')[1]!.split(/\n {2}[a-z]+:\n/)[0]!;
    expect(job).toContain('echo "KYRIE_SINCE=$since"');
    expect(job).toContain('bun run test:near');
  });
});
