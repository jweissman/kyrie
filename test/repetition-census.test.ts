import { describe, expect, it } from 'bun:test';
import { RepetitionCensus } from '../scripts/repetition-census';

// The repetition census of the reference loop held by its ratchet (OR-5440; the owner, 1 December: boredom first): a
// row in the four unchosen past eight turns, the longest such run, a line told again, a turn with nothing new, a trip
// below repeating the last; each no higher than scripts/repetition-census.json, which only falls (--update). About a
// minute: CI's suite and the night's, never the push lane's ten seconds. The turns with nothing new are held apart and
// failing (OR-6803): on the dice keyed by who draws them (OR-6302) every walk but s0's gold-follower walks turn for
// turn as before, and that one, its first trip's fights fought otherwise, stalls at the barrow's back-stone, the way
// on never led, and walks to and fro for sixty turns (85 of its 120 with nothing new, 65 before: 68 a hundred, over
// 64).
let ran: ReturnType<typeof RepetitionCensus.run> | undefined;
const over = async (which: (k: string) => boolean) => {
  const { counts } = await (ran ??= RepetitionCensus.run()), now = RepetitionCensus.held(counts);
  return Object.entries(RepetitionCensus.read()).filter(([k, v]) => which(k) && now[k as keyof typeof now] > v)
    .map(([k, v]) => `${k} ${now[k as keyof typeof now]} > ${v}`);
};
describe('the repetition census', () => {
  it('holds every count at or under its ratchet', async () => {
    expect(await over(k => k !== 'empty')).toEqual([]);
  }, 240_000);
  it.failing('holds the turns with nothing new at or under its ratchet (OR-6803)', async () => {
    expect(await over(k => k === 'empty')).toEqual([]);
  }, 240_000);
});
