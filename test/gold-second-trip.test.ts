import { describe, expect, it } from 'bun:test';
import { FirstQuarter } from '../scripts/first-quarter';

// The gold on a second trip out (the owner's play, 1 December, a softlock: "stuck in some infinite loop following the
// gold: old ride -> fallen stones -> landing -> old woods -> old ride"). The debt's second trip down, the deep already
// been to, read its aim as here at the woods' edge and lit nothing there, while the landing led back out to the edge:
// round and round. Every place the aim names already been, the gold leads on to it by a known way (AimLeading.ahead).
describe('the gold on a second trip out', () => {
  it('goes from the landing on into the old woods and down, never back and forth between the edge and the landing', async () => {
    const q = await FirstQuarter.walk('s0', 'debt', 'warrior', 56);
    const places = q.steps.map(x => x.place), seq = places.filter((p, i) => i === 0 || p !== places[i - 1]);
    const bounce = seq.filter((p, i) => i >= 2 && p === seq[i - 2]
      && ['the edge of the old woods', 'the landing at Oakhythe'].includes(p));
    expect(bounce, seq.join(' > ')).toEqual([]);
    expect(places.filter(p => p === 'the stair under the fallen stones').length).toBeGreaterThanOrEqual(2);
  }, 600000);
});
