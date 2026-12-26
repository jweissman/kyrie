import { describe, expect, it } from 'bun:test';
import { LandingCi, type CiRun } from '../../scripts/landing/ci-status';

// What the landing queue is told of a commit's CI (DR-435): it lands on this word, so what cannot be said is never
// green, and a run of another commit, or of a part of the suite, answers for nothing.
describe('what CI says of a commit, for the landing queue', () => {
  const run = (databaseId: number, o: Partial<CiRun> = {}): CiRun =>
    ({ databaseId, event: 'workflow_dispatch', status: 'completed', conclusion: 'success', headSha: 'a', ...o });
  const whole = () => [1, 2].map(n => ({ name: `suite ${n}/2`, conclusion: 'success' }));
  const said = (runs: CiRun[], jobs = whole, full = true) => LandingCi.said('a', runs, jobs, full).said;

  it('is green only by a run of that commit with every shard of the suite in it, where the change touches play', () => {
    expect(said([run(1)])).toBe('green');
    expect(said([run(1, { headSha: 'b' })])).toBe('unknown');
    expect(said([run(1)], () => [])).toBe('unknown');
    expect(said([run(1)], () => whole().slice(1))).toBe('unknown');
    expect(said([run(1)], () => [], false)).toBe('green');
  });
  it('is red, running or unknown as the newest of its runs is', () => {
    expect(said([run(1), run(2, { conclusion: 'failure' })])).toBe('red');
    expect(said([run(1, { conclusion: 'failure' }), run(2, { status: 'in_progress', conclusion: '' })])).toBe('running');
    expect(said([run(1, { conclusion: 'cancelled' })])).toBe('unknown');
    expect(said([run(1, { event: 'pull_request' })])).toBe('unknown');
    expect(said([])).toBe('unknown');
  });
  it('gives the queue the exit it reads each by', () => {
    expect(LandingCi.exits).toEqual({ green: 0, red: 1, running: 2, unknown: 3 });
  });
});
