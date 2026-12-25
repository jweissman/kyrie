import { describe, expect, it } from 'bun:test';
import { QualityBands } from '../../scripts/quality/bands';
import { StartTogether } from '../../scripts/quality/start-together';
import { PerformanceSynthesis } from '../../scripts/health/performance';

// The first frame and the first act measured together (OR-9361; the owner's review of 21 December, item 5.7): every
// first frame the experience gate reads has its first act beside it, the act pressed at once among them, which pays
// for what the world held through the frame; and the health page holds it to the first act's budget.
describe('the first frame and the first act, read together', () => {
  it('is read in pairs, each a time the gate holds or reports', () => {
    for (const [frame, act] of StartTogether.pairs) {
      expect([frame, act].filter(m => !(QualityBands.walked as readonly string[]).includes(m))).toEqual([]);
      expect([frame, act].every(m => QualityBands.timed.has(m))).toBe(true);
      expect(QualityBands.reported.has(frame)).toBe(QualityBands.reported.has(act));
    }
    expect(QualityBands.reported.has('atOnce')).toBe(false);
    expect(PerformanceSynthesis.measures.find(m => m.id === 'atOnce')?.target)
      .toBe(PerformanceSynthesis.measures.find(m => m.id === 'first')?.target);
  });
  it('charges the act pressed at once with what was held through the frame', () => {
    expect(StartTogether.read(2600.4, 770.2, 230.1)).toEqual({ start: 2600, first: 2831, atOnce: 3601 });
    expect(StartTogether.read(2600, 0, 230)).toEqual({ start: 2600, first: 2830, atOnce: 2830 });
  });
  it('does not hold a walk that read nothing where it has read something (OR-8108)', () => {
    expect([QualityBands.holds('page', null, 45.6), QualityBands.holds('page', 45, 45.6)]).toEqual([false, true]);
    // Never read yet, or asked of the network: nothing to hold it to.
    expect([QualityBands.holds('page', null, undefined), QualityBands.holds('ci', null, 3)]).toEqual([true, true]);
  });
});
