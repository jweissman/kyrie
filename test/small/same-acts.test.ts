import { describe, expect, it } from 'bun:test';
import { Quality } from '../../scripts/quality/quality';
import { QualityBands } from '../../scripts/quality/bands';
import { SameActs } from '../../scripts/quality/same-acts';

// The gate's reading of the same few acts in the same place every night (OR-13589). A revision's acts had grown by a
// quarter to a half while the gate said a turn was a tenth quicker: the walk it timed had changed.
describe('the same acts timed every night', () => {
  const acts = (ms: number, by = 20) => Array.from({ length: 20 }, () => ({ ms, by }));
  const began = SameActs.began.sameWait;
  it('says what an act costs over the reckoning beside it, and how far that is from where the revision began', () => {
    const { value, note } = SameActs.reading('sameWait', acts(began * 20 * 1.3));
    expect(value).toBe(1.79);
    expect(note).toContain('30% slower than on 20 December');
    expect(SameActs.reading('sameWait', acts(began * 20)).value).toBe(began);
  });
  it('sets a slower runner aside, and an act that a pause fell in', () => {
    expect(SameActs.reading('sameWalk', acts(90, 40)).value).toBe(SameActs.reading('sameWalk', acts(45, 20)).value);
    const paused = acts(45).map((x, i) => i % 3 ? x : { ms: 400, by: 20 });
    expect(SameActs.reading('sameWalk', paused).value).toBe(SameActs.reading('sameWalk', acts(45)).value);
  });
  it('holds the gate on a creep of a quarter, which no other band of a turn would', () => {
    for (const m of QualityBands.same) {
      expect(QualityBands.reported.has(m)).toBe(false);
      expect(Quality.holds(m, began * 1.1, began)).toBe(true);
      expect(Quality.holds(m, began * 1.25, began)).toBe(false);
    }
    expect(Quality.holds('turnSteady', 1.25, 1)).toBe(true);
    expect(Quality.holds('aheadSteady', 1.25, 1)).toBe(false);
  });
});
