import { describe, expect, it } from 'bun:test';
import { LastNight, type Night } from '../../scripts/health/last-night';
import { MissionExit } from '../../scripts/health/exit';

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
