import { describe, expect, it } from 'bun:test';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';

// Each level of a deep site says what it is (OR-11171; the owner, 24 December: "it doesn't seem to really
// have clear levels or some internal topology that's comprehensible"). Of the ten seeds' 65 levels none had said what
// it was for.
// Generator functions; no world assembled.
const drawn = DeepPurposes.order.flatMap(art => Array.from({ length: 40 }, (_, n) => {
  const key = `told${n}:w8:deep`, purpose = DeepBelow.extend(DeepPurposes.of(art)!, key);
  const layout = DeepLayouts.make(purpose, 'w8', key);
  return { purpose, layout };
}));
describe('what a level of a deep site says of itself', () => {
  it('is written for every level: what it was for, the one thing to be seen there, and what bars the way down', () => {
    for (const { purpose, layout } of drawn) {
      for (const [i, spec] of purpose.levels.entries()) {
        // The thing to be seen is in a room the level always has; and the level's own record holds all three (DR-403).
        const { purpose: use, landmark, gate, rooms } = layout.levels[i]!;
        expect([spec.id, rooms.find(r => r.id === landmark.room)?.role]).toEqual([spec.id, spec.landmark.at]);
        expect([use, landmark.seen, gate]).toEqual([spec.purpose, spec.landmark.seen, spec.gate]);
        expect(spec.purpose.split(' ').length + spec.landmark.seen.split(' ').length).toBeLessThanOrEqual(30);
        expect(spec.gate).toMatch(/^the /);
      }
    }
  });
});
