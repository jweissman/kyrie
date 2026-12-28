import { describe, expect, it } from 'bun:test';
import { ReckonedBeside } from '../../scripts/quality/reckoned-beside';
import { QualityBands } from '../../scripts/quality/bands';
import { Quality } from '../../scripts/quality/quality';

// A turn judged by the reckoning read beside it, and no longer by the runner it was walked on (OR-12855): one
// branch had read 116 ms a turn on one night and 97 on the next, the first red. A walk here is twelve turns, the third
// a journey of two legs, the fifth of two acts; the reckoning is run once before the first and once after each.
describe('a walk over the reckoning read beside each turn', () => {
  const turns = (slow: (turn: number) => number, grown = 1) => Array.from({ length: 12 }, (_, i) => {
    const by = slow(i) * grown;
    return { ms: (i === 2 ? 300 : 80) * by, legs: i === 2 ? [15 * by, 25 * by] : [],
      act: { n: i === 4 ? 2 : 1, ms: 16 * by } };
  });
  const runs = (slow: (turn: number) => number) => Array.from({ length: 13 }, (_, i) => 20 * slow(Math.max(0, i - 1)));
  const read = (slow: (turn: number) => number, grown = 1) => {
    const all = ReckonedBeside.of(runs(slow)).read(turns(slow, grown));
    return Object.fromEntries(Object.entries(all).map(([m, r]) => [m, r.value]));
  };
  const usual = { turnSteady: 4, stillSteady: 4, still95Steady: 4, decisionSteady: 0.8, decision95Steady: 0.8,
    legSteady: 0.75, leg95Steady: 0.75 };
  it('reads the same on a runner slower by half, or slower for half the walk and itself again at the end', () => {
    expect(read(() => 1)).toEqual(usual);
    expect(read(() => 1.5)).toEqual(usual);
    const part = read(i => i < 8 ? 1.5 : 1);
    expect([part.turnSteady, part.stillSteady, part.decisionSteady]).toEqual([4, 4, 0.8]);
  });
  it('is not moved by one run a pause fell in, and is by turns grown slower', () => {
    const paused = runs(() => 1).map((ms, i) => i === 6 ? ms * 5 : ms);
    expect(ReckonedBeside.of(paused).read(turns(() => 1)).still95Steady.value).toBe(4);
    const slower = read(() => 1.5, 1.3).turnSteady!;
    expect(slower).toBe(5.2);
    expect([QualityBands.holds('turnSteady', slower, 4), QualityBands.holds('turnSteady', 4.9, 4)]).toEqual([false, true]);
  });
  it('does not hold where nothing was read', () => {
    const none = ReckonedBeside.of([20]).read([]).legSteady;
    expect([none.value, QualityBands.holds('legSteady', none.value, 0.8)]).toEqual([null, false]);
  });
  it('says the milliseconds beside it with what they are owed, unmet while they are', () => {
    const { rows, failed } = Quality.table({ still: { value: 103, note: 'over 52 turns' }, decision: { value: 14, note: '' },
      stillSteady: { value: 5, note: '' } }, { stillSteady: 3.68 });
    expect(failed).toBe(1);
    expect(rows[2]).toEndWith('| 103 | — | reported | owed 30 ms, 3.4 times it: unmet; over 52 turns |');
    expect(rows[3]).toContain('| reported | owed 15 ms: met; ');
    expect(rows[4]).toContain('| 5 | 3.68 | **no** |');
  });
  it('holds each of them over the reckoning, and none in milliseconds', () => {
    for (const [ms, steady] of Object.entries(QualityBands.steady)) {
      expect([ms, QualityBands.reported.has(ms), QualityBands.reported.has(steady)]).toEqual([ms, true, false]);
      expect([steady, QualityBands.timed.has(steady), QualityBands.holds(ms, 9999, 1)]).toEqual([steady, true, true]);
      expect(QualityBands.slack[steady]).toBeLessThanOrEqual(QualityBands.slack[ms] ?? QualityBands.slackOf);
    }
  });
});
