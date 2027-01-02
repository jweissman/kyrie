import { expect, test } from 'bun:test';
import { HallRuns } from '../scripts/survival/hall-runs';

// A few runs by day of what test/hall-slope-runs asks of twenty-one by night. Of those twenty-one, by a hand that only
// circles, none was down before the sixtieth second, and one before the seventy-fifth.
test('who only runs in a ring outlives the first minute, and two in three of them a quarter more', () => {
  HallRuns.in('hall-of-the-tree');
  const all = ['run-0', 'run-1', 'run-2'].map(key => HallRuns.played(key, 'circles', undefined, 75));
  expect(Math.min(...all.map(r => r.seconds))).toBeGreaterThan(60);
  expect(all.filter(r => r.seconds >= 75).length).toBeGreaterThanOrEqual(2);
}, 60000);
