import { describe, expect, it } from 'bun:test';
import { LastNight, type Night } from '../../scripts/health/last-night';
import { MissionExit } from '../../scripts/health/exit';
import { Reds } from '../../scripts/health/reds';

// The exit's evidence is what main's last runs say (OR-12192): it had called a walk proved where its spec's file was
// there, passed or not, and an ordinary act in time by a reading three days old where main's last nightly had it over.
const clock = (lines: string[]) => lines.map(l => `2026-12-26T18:31:48.9416691Z ${l}`).join('\n');
const suite = clock(['##[group]test/walks.test.ts:', '(pass) the walks > one [12.00ms]', '##[endgroup]',
  'test/loop.test.ts:', '(pass) the loop > one [1.00ms]', '(fail) the loop > two [9.00ms]', '(pass) the loop > three',
  '2 tests failed:', '(fail) the loop > two [9.00ms]']);
const browser = clock(['FEEL 1280x800 {"acts":11,"settled":{"p50":179,"p95":320},"runner":[15.4,15.6]}',
  'FEEL 390x844 {"acts":11,"settled":{"p50":182,"p95":354},"runner":[15.4,15.5]}',
  'PLAY RETURN 1280x800 {"first":{"total":6315},"returns":[{"total":6497},{"total":6144}]}',
  'PLAY AHEAD 390x844 cold p50 169 max 187 runs=[166,187,169] engine={}',
  'IN THE PAGE drawn {"total":5556,"answered":6115} totals=[5522,5556] baseline=6784']);
const gate = clock(['quality readings: {"start":3720,"first":3870,"cold":null}']);
const none: Night = { proofs: {}, speeds: {} };
const at = (id: string, day: string) => ({ id, day });

describe('what main\'s last runs say', () => {
  it('is whether each spec asked for passed there, by the whole of its file', () => {
    expect([...LastNight.specs(suite)]).toEqual([['test/walks.test.ts', true], ['test/loop.test.ts', false]]);
    const night = LastNight.taken(none, at('1', '2026-12-26'), [suite], ['test/walks.test.ts', 'test/loop.test.ts',
      'test/never.test.ts']);
    expect(Object.entries(night.proofs).map(([f, p]) => [f, p.passed, p.run]))
      .toEqual([['test/walks.test.ts', true, '1'], ['test/loop.test.ts', false, '1']]);
  });
  it('is each speed there, an act\'s by its runner\'s own, and a later run\'s over an earlier one\'s', () => {
    const first = LastNight.taken(none, at('1', '2026-12-25'), [browser, gate], []);
    expect(Object.entries(first.speeds).map(([id, s]) => [id, s.low, s.high])).toEqual([['settled', 291, 322],
      ['play-first-act', 6144, 6497], ['play-ahead', 169, 169], ['play-drawn', 5556, 5556]]);
    expect(first.gate).toEqual({ run: '1', day: '2026-12-25', numbers: { start: 3720, first: 3870 } });
    const next = LastNight.taken(first, at('2', '2026-12-26'), [browser.replace('"p95":354', '"p95":300')], []);
    expect([next.speeds.settled!.run, next.speeds.settled!.high, next.gate!.run]).toEqual(['2', 291, '1']);
  });
  it('is what the exit counts as proof, and a spec no run of main has been read for is none', () => {
    expect(MissionExit.proofs.length).toBeGreaterThan(3);
    expect(MissionExit.proof('test/small/last-night.test.ts')).toMatchObject({ met: false,
      said: expect.stringContaining('no run of main\'s read') });
    expect(MissionExit.proof('test/no-such.test.ts')).toEqual({ met: false, said: 'no spec' });
  });
});

// The two shapes of a spec's failure as bun prints it, a gate's row not held, and a job that lost its runner.
const broke = (test: string, ms: number) => ['error: expect(received).toEqual(expected)', '', '  {',
  `-   "waits": [],`, `+   "waits": [ "green: ${ms} rows for time" ],`, '  }', '', '- Expected  - 1', '+ Received  + 1', '',
  '      at <anonymous> (/home/runner/kyrie/test/x.test.ts:16:8)', '', `(fail) ${test} [${ms}.50ms]`];
const part = clock(['##[group]test/village.test.ts:', '(pass) the village > has a green [3.00ms]',
  ...broke('the village > waits', 7), ...broke('the village > waits again', 8), '##[endgroup]',
  '##[group]test/small/green.test.ts:', ...broke('the green > waits', 3), '##[endgroup]',
  '3 tests failed:', '(fail) the village > waits [7.50ms]', '##[error]Process completed with exit code 1.']);
const thrown = clock(['##[group]test/page.test.ts:', 'error: No choice ^A torch', '      at pick (/home/x.ts:1:1)',
  '(fail) the page > opens [9.00ms]']);
const worlds = clock(['| Measure | Kind | Now | Held | Holds | Note |', '|---|---|---|---|---|---|',
  '| Best take | band | 155 | … to 100 | **no** | best take 465 |', '| Towns | band | 4 | 2 to 6 | yes | |',
  'error: script "quantity" exited with code 1', '##[error]Process completed with exit code 1.']);

describe('what a red night says of itself (OR-13332)', () => {
  it('is each red job\'s first failure, what it said, whether it is new, and the cheapest spec that shows it', () => {
    const jobs = [['suite 1/16', part], ['the page', thrown], ['the world gate', worlds],
      ['the loop', clock(['- homecoming: 7.5, kept 6.5', '##[error]Process completed with exit code 1.'])],
      ['suite 3/16', clock(['(pass) a > b [1.00ms]', '##[error]The runner has received a shutdown signal.'])], ['lost', '']]
      .map(([name, log]) => ({ name: name!, reds: Reds.of(log!) }));
    expect(jobs[0]!.reds.map(r => [r.file, r.what])).toEqual([['test/village.test.ts', 'the village > waits'],
      ['test/village.test.ts', 'the village > waits again'], ['test/small/green.test.ts', 'the green > waits']]);
    expect(Reds.told(jobs, new Set(['the page > opens']), { 'test/village.test.ts': 28_000,
      'test/small/green.test.ts': 900, 'test/page.test.ts': 60_000 })).toEqual([
      '- **suite 1/16**: test/village.test.ts, the village > waits: - "waits": [] + "waits": [ "green: 7 rows for time" ]. '
        + 'New tonight. The cheapest spec that shows it: test/small/green.test.ts (0.9 s). And 2 more: the village > waits '
        + 'again; the green > waits.',
      '- **the page**: test/page.test.ts, the page > opens: No choice ^A torch. It failed the night before too. No cheap '
        + 'spec shows it.',
      '- **the world gate**: Best take: 155 against at most 100; best take 465. New tonight.',
      '- **the loop**: homecoming: 7.5 against 6.5. New tonight.',
      '- **suite 3/16**: the job itself: The runner has received a shutdown signal. New tonight.',
      '- **lost**: the job itself: no log was kept: its runner was lost. New tonight.']);
  });
  it('is the file that does not load, by its name and what it threw', () => {
    const log = clock(['##[group]test/traces.test.ts:', '(pass) kept traces > come where they came [7.00ms]', '##[endgroup]',
      '##[group]test/witnesses.test.ts:', '# Unhandled error between tests', '-------------------------------',
      '27 |   if (!found) { throw new Error(`No witness in ${name}`); }', 'error: No witness in the Smoor country',
      '      at map (1:11)', '##[error]', ' 1 fail', ' 1 error', '##[error]Process completed with exit code 1.']);
    expect(Reds.of(log)).toEqual([{ what: 'witnesses does not load', file: 'test/witnesses.test.ts',
      said: 'No witness in the Smoor country' }]);
  });
});
