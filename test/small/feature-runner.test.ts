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
  // Each proof counts: of several only the last was read, so the others could fail, or be gone, unseen.
  for (const [how, second] of [['under one Spec', ''], ['each with its own Spec', `    Spec: test/look.test.ts
    In: a search
`]] as const) {
    it(`fails a scenario of two tests, ${how}, when either fails or is gone`, () => {
      const two = spec.replace('is not run here', 'finds it once').replace('toBe(false)', 'toBe(true)');
      const file = FeatureFiles.parse(feature.replace('    Test: finds what was hidden\n',
        `    Test: finds what was hidden\n${second}    Test: finds it once\n`), 'doc/features/I-play/looking.feature');
      const [s] = file.scenarios, ctx = { quarantine: new Set<string>(), runs: new Map<string, string>() };
      expect(FeatureFiles.proofs(s!).map(p => FeatureFiles.named(p)))
        .toEqual(['a search finds what was hidden', 'a search finds it once']);
      const ran = (text: string) => {
        writeFileSync(join(root, 'test/look.test.ts'), text);
        FeatureCoverage.forget();
        const [r] = FeatureRunner.run(root, [{ ...file, scenarios: [s!] }], false);
        return [r!.result, r!.why ?? '', FeatureCoverage.broken(root, s!, ctx) ?? ''];
      };
      expect(ran(two)).toEqual(['pass', '', '']);
      expect(ran(two.replace('toBe(2)', 'toBe(3)'))).toEqual(['fail', 'failed: finds what was hidden', '']);
      expect(ran(two.replace('toBe(true)', 'toBe(false)'))).toEqual(['fail', 'failed: finds it once', '']);
      for (const gone of ['finds what was hidden', 'finds it once']) {
        expect(ran(two.replace(gone, 'is renamed'))).toEqual(['fail', `matched no test: ${gone}`,
          `no test "${gone}" in test/look.test.ts`]);
      }
    }, 30_000);
  }
  // A Spec that met another before its own Test was lost, and the scenario passed on the last one alone.
  it('fails a scenario whose first Spec names no Test, though the next proof holds, and names that Spec', () => {
    const file = FeatureFiles.parse(feature.replace('    Spec: test/look.test.ts\n',
      '    Spec: test/bare.test.ts\n    Spec: test/look.test.ts\n'), 'doc/features/I-play/looking.feature');
    const [s] = file.scenarios, ctx = { quarantine: new Set<string>(), runs: new Map<string, string>() };
    writeFileSync(join(root, 'test/look.test.ts'), spec);
    FeatureCoverage.forget();
    expect(FeatureFiles.proofs(s!).map(p => [p.spec, p.within, p.test]))
      .toEqual([['test/bare.test.ts', [], undefined], ['test/look.test.ts', ['a search'], 'finds what was hidden']]);
    const [r] = FeatureRunner.run(root, [{ ...file, scenarios: [s!] }], false);
    expect([r!.result, r!.why]).toEqual(['fail', 'no Test named in test/bare.test.ts']);
    expect(FeatureCoverage.broken(root, s!, ctx)).toBe('no Test named in test/bare.test.ts');
  }, 30_000);
  it('reads the names a table kept in a const gives its tests, and no name its rows do not hold', () => {
    const text = `  const homes: [string, number][] = [\n    ['right', 1],\n    ['ill', 2],\n  ];
  it.each(homes)('comes home %s, once', () => {});\n  it.each(gone)('goes %s', () => {});\n`;
    expect(FeatureCoverage.calls(text).map(c => c.words)).toEqual(['comes home right, once', 'comes home ill, once']);
  });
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
