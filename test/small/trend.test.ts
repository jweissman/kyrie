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
  it('opens the health page with what moved, the most first, and leaves out what did not', () => {
    const nights = [18, 19, 20].map((d, i) => night(d, { commitment: 3, start: 3000 - i * 500, country: 1000,
      routine: 60 + i * 10, unsensed: 200 - i * 90 }));
    const said = Trend.moved(nights).split('\n');
    expect(said.slice(1, 4)).toEqual([' Better', '  sentences of no sense: 200 to 20 (by 90%; last night 20 for 110)',
      '  a new life to its first frame: 3000 to 2000 (by 33%, 2.0 times its target)']);
    expect(said.slice(4, 6)).toEqual([' Worse', '  moves that are errands and walking (%): 60 to 80 (by 33%)']);
    expect(Trend.moved(nights)).not.toContain('drawing the country');
  });
});
