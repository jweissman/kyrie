import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ChangedSpecs } from '../../scripts/test-changed';
import { TestLane } from '../../scripts/test-lane';
import { Glob } from 'bun';

// No test over ten seconds on the push suite (the owner, 24 November: "I don't think any test that takes more than
// 10s to run belongs on core CI"). The push lane takes the files under ten kept seconds (test/lanes.json, by
// test/timings.json, kept from the night's run by scripts/timings-from-ci.ts) and every file of test/small, so
// test/small holds none over ten seconds; what is slower is the night's, and the world canary's before landing
// (test/canary.json).
describe('the push lane', () => {
  const lanes = JSON.parse(readFileSync('test/lanes.json', 'utf8')) as { push: { under: number } };
  const kept = (JSON.parse(readFileSync('test/timings.json', 'utf8')) as { files: Record<string, number> }).files;
  it('takes no file over ten seconds', () => {
    expect(lanes.push.under).toBeLessThanOrEqual(10000);
  });
  it('holds no file of test/small over ten kept seconds', () => {
    const small = [...new Glob('test/small/*.test.ts').scanSync('.')];
    expect(small.filter(f => (kept[f] ?? 0) > 10000).map(f => `${f}: ${Math.round(kept[f]! / 1000)} s`)).toEqual([]);
  });
  it('selects the world canary for the library and for individual scenario placements', () => {
    expect(ChangedSpecs.moves(['doc/dev/authoring.md', 'data/scenarios/library.json'])).toBe(true);
    expect(ChangedSpecs.moves(['data/scenarios/ditch.scenario.json'])).toBe(true);
    expect(ChangedSpecs.moves(['doc/dev/authoring.md', 'test/small/push-lane.test.ts'])).toBe(false);
  });
  it('names in the canary only specs that are there', () => {
    const canary = JSON.parse(readFileSync('test/canary.json', 'utf8')) as { specs: { file: string }[] };
    const all = new Set([...new Glob('test/**/*.test.ts').scanSync('.')]);
    expect(canary.specs.map(s => s.file).filter(f => !all.has(f))).toEqual([]);
  });
  it('keeps the world canary within its budget (about two minutes on six workers)', () => {
    const canary = JSON.parse(readFileSync('test/canary.json', 'utf8')) as { specs: { file: string }[];
      budget: { cpuSeconds: number; fileSeconds: number } };
    const times = canary.specs.map(s => kept[s.file] ?? 0);
    expect(times.reduce((a, b) => a + b, 0) / 1000).toBeLessThanOrEqual(canary.budget.cpuSeconds);
    const over = canary.specs.filter(s => (kept[s.file] ?? 0) / 1000 > canary.budget.fileSeconds);
    expect(over.map(s => s.file)).toEqual([]);
  });
});
// A quarantine's red is read by nobody, so it holds a case and not a file (the lead, 31 December): one slow case of six
// had kept five steady ones out of every lane for five weeks, and one of them was red.
describe('the quarantine', () => {
  const { files } = JSON.parse(readFileSync('test/quarantine.json', 'utf8')) as {
    files: Record<string, { since: string; why: string; lower: string }> };
  it('holds files of one case each, and says of each since when, why, and what would replace it', () => {
    const cases = (file: string) => readFileSync(file, 'utf8').match(/^\s*(?:it|test)(?:\.\w+(?:\([^)]*\))?)*\(/gm)?.length;
    expect(Object.keys(files).map(f => [f, cases(f)])).toEqual(Object.keys(files).map(f => [f, 1]));
    expect(Object.values(files).filter(f => !(f.since && f.why && f.lower))).toEqual([]);
  });
});
// The night's own (test/lanes.json's night): specs that measure the corpus rather than a change are run by the
// nightly's `all` lane and never by `branch`, the lane a run asked for on a branch takes (lanes.yml; 3 December: the
// adventures played census's four shards had cost fifty CI-minutes a branch's lane).
describe('the branch lane', () => {
  const night = Object.keys((JSON.parse(readFileSync('test/lanes.json', 'utf8')) as {
    night?: Record<string, string> }).night ?? {});
  it('is the whole suite but the night\'s own, each of which is there', () => {
    const all = TestLane.of('all'), branch = TestLane.of('branch');
    expect(night.length).toBeGreaterThan(0);
    expect(night.filter(f => !all.includes(f))).toEqual([]);
    expect(branch.filter(f => night.includes(f))).toEqual([]);
    expect(all.filter(f => !branch.includes(f)).sort()).toEqual([...night].sort());
  });
  it('is the lane CI runs on a branch asked for by hand', () => {
    expect(readFileSync('.github/workflows/lanes.yml', 'utf8')).toContain("test-lane.ts ${{ inputs.only && 'branch' || 'all' }}");
  });
});
// The week's own (OR-14100, DR-680): a walk too long for every night, whose claim something cheaper holds each night.
describe('the week\'s lane', () => {
  it('leaves every spec in one lane and no other, so that none falls out of all', () => {
    const lanes = TestLane.whole.flatMap(name => TestLane.of(name)), files = new Bun.Glob('{test,packages}/**/*.test.ts');
    const there = [...files.scanSync('.')].filter(f => !f.includes('node_modules') && f !== TestLane.adventures);
    expect(lanes.sort()).toEqual(there.sort());
  });
  it('says of each spec why, and names specs of the night that hold its claim', () => {
    const week = Object.values(TestLane.lanes.week), night = TestLane.of('all');
    expect(week.filter(w => !w.why || !w.nightly.length || w.nightly.some(s => !night.includes(s)))).toEqual([]);
  });
  it('is run by a workflow, as each of the others is', () => {
    const runs = ['lanes', 'weekly', 'quarantine'].map(w => readFileSync(`.github/workflows/${w}.yml`, 'utf8')).join('\n');
    const run = [...runs.matchAll(/test-lane\.ts (?:\$\{\{ inputs\.only && 'branch' \|\| ')?(\w+)/g)].map(m => m[1]!);
    expect([...new Set(run)].sort()).toEqual([...TestLane.whole].sort());
  });
});
// "The nightly should just be last night's runs", and a push is checked in about a minute (the owner, 28 December;
// DR-521, OR-13305).
describe('what runs when', () => {
  const workflow = (name: string) => readFileSync(`.github/workflows/${name}.yml`, 'utf8');
  it('checks a push in four jobs, runs every lane at night and by no dispatch, and any lane when it is asked for', () => {
    const jobs = [...workflow('ci').split('\njobs:\n')[1]!.matchAll(/^ {2}([a-z-]+):$/gm)].map(m => m[1]);
    expect(jobs).toEqual(['check', 'small', 'near', 'boot']);
    expect(workflow('nightly')).not.toContain('dispatch:');
    for (const name of ['nightly', 'on-demand']) {
      expect(workflow(name)).toContain('uses: ./.github/workflows/lanes.yml');
    }
  });
  it('runs some specs by name in one job of their own, and no lane beside them', () => {
    const asked = workflow('on-demand');
    expect(asked).toContain("if: ${{ inputs.run == 'specs' }}");
    expect(asked).toContain('fromJSON(\'["watched", "loops", "led-long", "specs"]\')');
  });
});
describe('the nightly contact sheets', () => {
  it('draws the key pages at a large desk\'s size too', () => {
    expect(readFileSync('.github/workflows/contact-sheets.yml', 'utf8'))
      .toContain('--sizes 1920x1440 --walks title,make,hour,fight,rail');
  });
});
