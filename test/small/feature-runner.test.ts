import { afterAll, describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FeatureCoverage } from '../../scripts/features/coverage';
import { FeatureFiles } from '../../scripts/features/file';
import { FeatureRunner } from '../../scripts/features/run';

// The feature files run (doc/architecture/registers.md): a capability's met scenarios run by their specs' test names,
// one bun test a spec, judged from its junit report. Proved in a root of its own, by breaking and restoring: the spec
// passes, then fails when its test is broken, then matches no test when it is renamed, then passes again restored; a
// wanted scenario is counted pending and never run; and the run is kept, for the census to read a failing proof.
const root = mkdtempSync(join(tmpdir(), 'kyrie-features-'));
const spec = `import { describe, expect, it } from 'bun:test';
describe('a search', () => {
  it('finds what was hidden', () => { expect(1 + 1).toBe(2); });
  it('is not run here', () => { expect(true).toBe(false); });
});
`;
const feature = `Feature: Looking
  Scenario: a search finds what was hidden
    Spec: test/look.test.ts
    In: a search
    Test: finds what was hidden

  @OR-9 @P2 @requirement
  Scenario: a second look gives more
    Wanted: a second look gives more
`;
mkdirSync(join(root, 'test'), { recursive: true });
mkdirSync(join(root, 'doc/features/I-play'), { recursive: true });
writeFileSync(join(root, 'doc/features/I-play/looking.feature'), feature);
afterAll(() => rmSync(root, { recursive: true, force: true }));
describe('the feature runner', () => {
  const files = () => FeatureFiles.all(root), said = (s: string) => {
    writeFileSync(join(root, 'test/look.test.ts'), s);
    return FeatureRunner.run(root, files()).map(r => [r.scenario.title, r.result, r.why ?? '']);
  };
  it('runs a met scenario\'s spec by its test name, and fails when it fails, until it is restored', () => {
    expect(said(spec)).toEqual([['a second look gives more', 'pending', ''],
      ['a search finds what was hidden', 'pass', '']]);
    expect(said(spec.replace('toBe(2)', 'toBe(3)'))[1]).toEqual(['a search finds what was hidden', 'fail', 'failed']);
    const kept = JSON.parse(readFileSync(join(root, FeatureCoverage.runs), 'utf8')) as { results: object };
    expect(Object.values(kept.results).map(v => (v as { result: string }).result)).toEqual(['fail']);
    FeatureCoverage.forget();
    const [s] = files()[0]!.scenarios;
    expect(FeatureCoverage.broken(root, s!, { quarantine: new Set(), runs: FeatureCoverage.recorded(root) }))
      .toBe('failed on its last run');
    expect(said(spec.replace('finds what was hidden', 'finds what was put away'))[1]![1]).toBe('fail');
    expect(said(spec)[1]).toEqual(['a search finds what was hidden', 'pass', '']);
  }, 30_000);
  it('says a proof that does not hold without running it: no spec, no such test, a test declared todo', () => {
    FeatureCoverage.forget();
    writeFileSync(join(root, 'test/look.test.ts'), spec.replace('it(\'finds', 'it.todo(\'finds'));
    const [s] = files()[0]!.scenarios, ctx = { quarantine: new Set<string>(), runs: new Map<string, string>() };
    expect(FeatureCoverage.broken(root, s!, ctx)).toBe('"finds what was hidden" is declared todo');
    expect(FeatureCoverage.broken(root, { ...s!, test: 'nothing' }, ctx)).toBe('no test "nothing" in test/look.test.ts');
    expect(FeatureCoverage.broken(root, { ...s!, spec: 'test/gone.test.ts' }, ctx)).toBe('no spec test/gone.test.ts');
    expect(FeatureCoverage.broken(root, s!, { ...ctx, quarantine: new Set(['test/look.test.ts']) }))
      .toBe('test/look.test.ts is quarantined');
  });
});
