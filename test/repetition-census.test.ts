import { describe, expect, it } from 'bun:test';
import { RepetitionCensus } from '../scripts/repetition-census';

// The repetition census of the reference loop held by its ratchet (OR-5440; the owner, 1 December: boredom first): a
// row in the four unchosen past eight turns, the longest such run, a line told again, a turn with nothing new, a trip
// below repeating the last; each no higher than ratchets.json, which only falls (--update). About a
// minute: CI's suite and the night's, never the push lane's ten seconds.
describe('the repetition census', () => {
  it('refuses to update its ratchets from a shortened walk', async () => {
    await expect(RepetitionCensus.main(['--steps', '1', '--update'])).rejects.toThrow('shortened repetition walk');
  });
  it('holds every count at or under its ratchet', async () => {
    const { counts } = await RepetitionCensus.run(), now = RepetitionCensus.held(counts), was = RepetitionCensus.read();
    const over = Object.entries(was).filter(([k, v]) => now[k as keyof typeof now] > v)
      .map(([k, v]) => `${k} ${now[k as keyof typeof now]} > ${v}`);
    expect(over).toEqual([]);
  }, 240_000);
});
