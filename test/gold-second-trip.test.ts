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
// The town's end is any of the village's own places since 28 December (DR-510; the landing or the inn until then,
// OR-11544), and the way in is by the crypt under its church as well as by the woods: neither is gone back and forth
// to. This life goes down twice, once by each: into the crypt, and home over the fight that holds its way; then by the
// stones, to the barrow and home.
// The cleric's life since 26 December. The warrior's takes along whoever waits on the stair and wins the barrow in one
// trip, then goes on down, a way the page gives no gold and calls "at a risk", and dies below: no second trip to hold.
// Seventy steps since 31 December: its first trip takes the barrow's first level whole now, with a friend from the
// stair and two fights at the back-stone, and is home at its forty-second.
describe('the gold on a second trip out', () => {
  it('goes from the village on down, never back and forth between it and either way in', async () => {
    const q = await FirstQuarter.walk('s0', 'debt', 'cleric', 70);
    const places = q.steps.map(x => x.place), seq = places.filter((p, i) => i === 0 || p !== places[i - 1]);
    const ends = [/^(the edge of the old woods|the crypt)$/,
      /^(Streamhold green|the gate of Streamhold|the church of Lugh|Finnan's house|the smithy)$/];
    const end = (p: string) => ends.findIndex(e => e.test(p));
    const bounce = seq.filter((p, i) => i >= 2 && p === seq[i - 2] && end(p) >= 0 && end(seq[i - 1]!) === 1 - end(p));
    const downs = seq.filter((p, i) => i > 0 && end(seq[i - 1]!) === 1 && /crypt|woods|fallen stones/.test(p));
    expect(downs.length, seq.join(' > ')).toBeGreaterThanOrEqual(2);
    expect(bounce, seq.join(' > ')).toEqual([]);
    expect(seq.filter(p => p === 'the stair under the fallen stones').length).toBeGreaterThanOrEqual(2);
  }, 600000);
});
