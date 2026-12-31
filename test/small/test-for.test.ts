import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { Components } from '../../scripts/components';
import { CorpusReaders } from '../../scripts/corpus-readers';
import { ImportGraph } from '../../scripts/import-graph';
import { SmallLane } from '../../scripts/small-lane';
import { TestFor } from '../../scripts/test-for';

// The inner loop's specs for a change (scripts/test-for.ts, OR-8706): nearest first within a budget of kept time.
// The small ones, and one of the suite's own: to read what every spec there is imports takes a second.
const specs = [...SmallLane.specs(), 'test/goings-on-clocks.test.ts'];
describe('the specs for a change', () => {
  it('stand as near as what they import: itself, a changed file, its component, then further', () => {
    const own = 'test/small/ratchet-merge.test.ts', near = TestFor.near([own, 'scripts/ratchet-merge.ts'], specs);
    expect(near.get(own)).toBe(0);
    // Of its component, or as a reader of every script nearer still.
    expect(near.get('test/small/ledger-merge.test.ts')).toBeOneOf([1.2, 1.5]);
    expect(near.has('packages/kyr-lang/test/interpreter-start.test.ts')).toBe(false);
  });
  it('take in a spec that names a changed file of data, or its folder', () => {
    const near = TestFor.near(['test/fixtures/corpus-words/quantity-readings.json'], specs);
    expect(near.get('test/small/corpus-ledger.test.ts')).toBe(1);
  });
  it('are chosen nearest first, then cheapest, within the budget, a changed one whatever it costs', () => {
    const near = new Map([['far', 3], ['dear', 1], ['cheap', 1], ['own', 0], ['untimed', 2]]);
    const chosen = (budget: number) => TestFor.choose(near, { far: 10, dear: 900, cheap: 20, own: 5000 }, budget)
      .map(({ spec }) => spec);
    expect(chosen(30930)).toEqual(['own', 'cheap', 'dear', 'untimed', 'far']);
    expect(chosen(930)).toEqual(['own', 'cheap', 'dear', 'far']);
    expect(chosen(0)).toEqual(['own']);
  });
  it('know what a program and a spec with a cast in it import', () => {
    expect(ImportGraph.deps('scripts/matrix-walk.ts')).toContain('src/autoplay/run.ts');
    expect(ImportGraph.atOnce('scripts/reports.ts')).toEqual(['scripts/report-maker.ts']);
    expect(ImportGraph.atOnce('scripts/report-maker.ts')).not.toContain('src/cli/handbook.ts');
  });
  it('know a component by the files it has', () => {
    expect(Components.fights.filter(name => !existsSync(`src/${name}.ts`))).toEqual([]);
    expect(Object.keys(Components.paths).filter(name => !Components.files(name).length)).toEqual([]);
    expect(['src/blows/blow-weight.ts', 'src/battle.ts', 'src/model.ts'].map(path => Components.of(path)))
      .toEqual(['combat', 'combat', 'runtime']);
  });
});

// The specs that read a kind of file whole, found by what they and their scripts name (OR-14013).
describe('the specs that read what was changed', () => {
  const small = (...names: string[]) => names.map(n => `test/small/${n}.test.ts`);
  const missed = (file: string, names: string[]) => {
    const found = new Set(CorpusReaders.of([file], specs));
    return names.filter(name => !found.has(name));
  };
  it('are read from a glob, a folder, a file and a folder joined of its parts, and not from a comment', () => {
    expect(CorpusReaders.named(`
      // new Glob('doc/**/*.md')
      new Glob('data/**/*.{kyr,kyrt}').scanSync('.'); read('../../web/reader/frame.css'); read(\`data/kits/\${id}\`);
      readdirSync(join(this.root, 'data', 'origins')); await import('../src/kyrie.ts');`))
      .toEqual(['data/**/*.{kyr,kyrt}', 'web/reader/frame.css', 'data/kits/*', 'data/origins/']);
    const [glob, folder] = ['data/**/*.{kyr,kyrt}', 'data/origins/'];
    expect([glob, folder, 'data/origins/a.kyrt'].map(p => CorpusReaders.matches(p, 'data/origins/a.kyrt')))
      .toEqual([true, true, true]);
    expect([glob, folder].map(p => CorpusReaders.matches(p, 'data/origins-old/a.json'))).toEqual([false, false]);
  });
  // Each stood red on main, or passed its ratchet on a branch, with every job of its push green (31 December).
  it('are found from what they read', () => {
    expect(missed('data/origins/prologue.kyrt', small('clause-load', 'sound', 'empty-words', 'first-hex-common')))
      .toEqual([]);
    expect(missed('data/situations/stately-home/guest.kyr', ['test/goings-on-clocks.test.ts'])).toEqual([]);
    expect(missed('packages/kyr-lang/src/index.ts', ['packages/kyr-lang/test/public-exports.test.ts'])).toEqual([]);
    expect(missed('test/features/interface/spectrum-fight.pin.test.ts', small('feature-map'))).toEqual([]);
  });
  it('are run by the push, the small ones and the quick, and few enough to be', () => {
    const run = SmallLane.touched(['data/origins/prologue.kyrt'], specs), costs = SmallLane.costs();
    expect(run).toContain('test/small/clause-load.test.ts');
    expect(run.reduce((n, s) => n + (costs[s] ?? 0), 0)).toBeLessThan(SmallLane.budget);
    // CI checks out one commit alone, and tells the lane which the push came upon.
    const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
    expect(ci).toContain('echo "KYRIE_SINCE=$since"');
  });
  it('are not guessed at where what changed cannot be told', () => {
    expect(() => TestFor.changed('no-such-commit')).toThrow('cannot be told');
  });
});
