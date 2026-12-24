import { describe, expect, it } from 'bun:test';
import { RunnerSpeed } from '../support/runner-speed';
import { SteadyReckoning } from '../../scripts/quality/steady-reckoning';

// A time read in a browser with its runner's own speed read out (OR-7614): a runner half as slow again is told from
// an act grown slower, and no reading makes a time over its target on a usual runner pass.
describe('a time steadied by its runner', () => {
  const { usual } = RunnerSpeed;
  it('is as it was on a usual runner, and on a quicker one', () => {
    expect([RunnerSpeed.steadied(301, [usual, usual]), RunnerSpeed.steadied(301, [usual / 2, usual / 2])])
      .toEqual([301, 301]);
  });
  it('is read out on a slower one, by the quicker of its readings', () => {
    expect([RunnerSpeed.steadied(360, [usual * 1.5, usual * 1.5]), RunnerSpeed.steadied(360, [usual * 1.5, usual])])
      .toEqual([240, 360]);
  });
  it('reads the reckoning the start is read over, as its own text', () => {
    expect(new Function(`return ${RunnerSpeed.script}`)()).toBeGreaterThan(0);
    expect(RunnerSpeed.script).toContain(SteadyReckoning.worked.toString());
  });
});
