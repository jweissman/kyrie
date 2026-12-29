import { describe, expect, it } from 'bun:test';
import type { NightRead } from '../../scripts/stats/night-reads';
import { Trend } from '../../scripts/stats/trend';

// What moved, night by night (scripts/support trend): a speed is said by one runner's pace, a move by the middles of
// the first nights and the last, and one night out of line is said beside them.
const night = (day: number, values: Record<string, number>): NightRead => ({ day: `2026-12-${day}`, run: day, values });
const start = Trend.groups[0]!.rows[0]!, routine = Trend.groups[3]!.rows.find(r => r.id === 'routine')!;
describe('what moved, night by night', () => {
  it('reads a slow runner\'s night and a quick one\'s as one speed', () => {
    const nights = [night(18, { start: 3000, commitment: 3 }), night(19, { start: 4500, commitment: 4.5 }),
      night(20, { start: 3000, commitment: 3 })];
    expect(Trend.paced(nights, start)).toEqual([3000, 3000, 3000]);
    expect(Trend.word(Trend.paced(nights, start), start)).toBe('no move, 3.0 times its target');
  });
  it('says which way each measure went, by the way it ought to go', () => {
    expect(Trend.word([4000, 4000, 2000], start)).toStartWith('better by 50%, 2.0 times its target');
    expect(Trend.word([60, 60, 60, 75, 75, 75], routine)).toBe('WORSE by 25%');
  });
  it('says one night out of line beside the nights before it, and a speed not read as not read', () => {
    expect(Trend.word([60, 60, 60, 60, 60, 90], routine)).toBe('WORSE by 25%; last night 90 for 60');
    expect(Trend.paced([night(18, { start: 0, commitment: 3 })], start)).toEqual([undefined]);
  });
});
