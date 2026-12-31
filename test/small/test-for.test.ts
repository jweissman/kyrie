import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { Components } from '../../scripts/components';
import { ImportGraph } from '../../scripts/import-graph';
import { TestFor } from '../../scripts/test-for';

// The inner loop's specs for a change (scripts/test-for.ts, OR-8706): nearest first within a budget of kept time.
describe('the specs for a change', () => {
  it('stand as near as what they import: itself, a changed file, its component, then further', () => {
    const own = 'test/small/ratchet-merge.test.ts', near = TestFor.near([own, 'scripts/ratchet-merge.ts'], TestFor.specs());
    expect(near.get(own)).toBe(0);
    expect(near.get('test/small/ledger-merge.test.ts')).toBe(1.5);
    expect(near.has('packages/kyr-lang/test/interpreter-start.test.ts')).toBe(false);
  });
  it('take in a spec that names a changed file of data, or its folder', () => {
    const near = TestFor.near(['test/fixtures/corpus-words/quantity-readings.json'], TestFor.specs());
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
