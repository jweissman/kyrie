import { describe, expect, it } from 'bun:test';
import { FirstQuarter } from '../scripts/first-quarter';

// The gold on a second trip out (the owner's play, 1 December, a softlock: "stuck in some infinite loop following the
// gold: old ride -> fallen stones -> landing -> old woods -> old ride"). The debt's second trip down, the deep already
// been to, read its aim as here at the woods' edge and lit nothing there, while the landing led back out to the edge:
// round and round. Every place the aim names already been, the gold leads on to it by a known way (AimLeading.ahead).
// From the one to the other and back is what is held, by whatever name the landing goes (Oakhythe's had been looked
// for, and s0's is Streamhold's): the edge twice with an errand in the town between is no such round (25 December: a
// journey home halted at the edge, the robbers' spoils sold at the store, and out by the edge again to the pinfold).
// The two trips are what the walk must have made; whether a journey stops at the edge is the road's to say.
// The town's end is the landing or the inn (25 December, OR-11544): the company's fight in the barrow beyond it, the
// gold goes home to whoever there would come along, straight to Finnan's house, and no more by the landing for whatever
// else is there.
// The cleric's life since 26 December. The warrior's takes along whoever waits on the stair and wins the barrow in one
// trip, then goes on down, a way the page gives no gold and calls "at a risk", and dies below: no second trip to hold.
describe('the gold on a second trip out', () => {
  it('goes from the landing on into the old woods and down, never back and forth between the edge and the landing', async () => {
    const q = await FirstQuarter.walk('s0', 'debt', 'cleric', 56);
    const places = q.steps.map(x => x.place), seq = places.filter((p, i) => i === 0 || p !== places[i - 1]);
    const ends = [/^the edge of the old woods$/, /^(the landing at |Finnan's house$)/];
    const end = (p: string) => ends.findIndex(e => e.test(p));
    const bounce = seq.filter((p, i) => i >= 2 && p === seq[i - 2] && end(p) >= 0 && end(seq[i - 1]!) === 1 - end(p));
    expect(seq.some(p => end(p) === 1)).toBe(true);
    expect(bounce, seq.join(' > ')).toEqual([]);
    expect(seq.filter(p => p === 'the stair under the fallen stones').length).toBeGreaterThanOrEqual(2);
  }, 600000);
});
