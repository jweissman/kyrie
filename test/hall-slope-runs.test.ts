import { expect, test } from 'bun:test';
import { HallRuns } from '../scripts/survival/hall-runs';

// Whole runs in the hall of the tree by two simple hands (DR-729, OR-14346). One that goes round and round whatever
// comes lives past the kind first minute, and is down long before the sixteenth level; one on the same round, that looks
// a second ahead and turns, gets there.
test('whoever only runs in a ring is down by the fourth minute, and who looks and turns comes to the sixteenth level', () => {
  HallRuns.in('hall-of-the-tree');
  const ended = (hand: 'circles' | 'weaves', many: number): { seconds: number; level: number }[] =>
    Array.from({ length: many }, (_, i) => HallRuns.played(`run-${i}`, hand, undefined, 270))
      .sort((a, b) => a.seconds - b.seconds);
  const rings = ended('circles', 7), turns = ended('weaves', 3);
  expect(rings[0]!.seconds).toBeGreaterThan(60);
  expect(rings[3]!.seconds).toBeGreaterThan(100);
  expect(rings[3]!.seconds).toBeLessThan(240);
  expect(rings[3]!.level).toBeLessThan(15);
  expect(turns[1]!.level).toBeGreaterThanOrEqual(16);
}, 400000);
