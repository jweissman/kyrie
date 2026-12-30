import { describe, expect, it } from 'bun:test';
import { RepetitionCensus } from '../scripts/repetition-census';
import { Wanderers } from '../scripts/wanderers';

// The repetition census of the reference loop held by its ratchet (OR-5440; the owner, 1 December: boredom first): a
// row in the four unchosen past eight turns, the longest such run, a line told again, a turn with nothing new, a trip
// below repeating the last; each no higher than ratchets.json, which only falls (--update). Lines told again and trips
// are held to the line over the walks no draw steers, and over four lives of the wanderer on their mean, with the slack
// the draw alone takes (DR-543). About six minutes: the night's, never the push lane's ten seconds.
describe('the repetition census', () => {
  let walks: ReturnType<typeof RepetitionCensus.run> | undefined;
  const run = () => walks ??= RepetitionCensus.run();
  it('refuses to update its ratchets from a shortened walk', async () => {
    await expect(RepetitionCensus.main(['--steps', '1', '--update'])).rejects.toThrow('shortened repetition walk');
  });
  it('holds every count at or under its ratchet', async () => {
    const { counts, walked } = await run();
    const now = RepetitionCensus.held(walked), was = RepetitionCensus.read();
    const over = Object.entries(was).filter(([k, v]) => now[k as keyof typeof now] > v)
      .map(([k, v]) => `${k} ${now[k as keyof typeof now]} > ${v}`);
    if (over.length) {
      console.log('Repetition', now, counts.worst, counts.lines);
      for (const w of walked) {
        console.log(w.walk, w.turns.length, 'turns,', w.turns.filter(t => !t.fresh).length, 'empty');
      }
      const stalled = new Set(counts.worst.filter(o => o.run > was.longest).map(o => o.walk));
      for (const w of walked.filter(x => stalled.has(x.walk) || x.trips.some(RepetitionCensus.repeats))) {
        console.log(w.walk, JSON.stringify(w.trips));
        for (const t of w.turns) {
          console.log(w.walk, t.n, t.chose, t.at, JSON.stringify(t.aimed ?? []), JSON.stringify(t.four));
        }
      }
    }
    // Every walk of it went on some while: nothing is told again on a walk that never left (OR-13829).
    expect(walked.filter(w => w.turns.length < 5).map(w => w.walk)).toEqual([]);
    expect(over).toEqual([]);
  }, 480_000);
  it('holds the wanderer\'s mean life within what its draws alone move it', async () => {
    const lives = await Wanderers.run((await run()).walked), over = Wanderers.over(Wanderers.held(lives));
    for (const w of lives) { console.log(w.walk, w.turns.length, 'turns', Wanderers.held([w])); }
    expect(over).toEqual([]);
  }, 960_000);
});
