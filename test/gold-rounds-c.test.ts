import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';

// The gold's contract over a life the owner played, followed by the page's leads alone for 160 moves (its invariants:
// never gold on a risk its own row says could kill, never a way into a fight beyond the company, never round a cycle,
// never a stop without a word). Two more were walked here till 31 December, each now held by the fragment its defect
// came to: a warrior on talirawe, never led out to whoever would go along (test/small/gold-out-to-help), and a commoner
// on s7, led between the places of two aims held (test/small/idle-after-wait).
// The owner's life of 13 December (OR-8551): led back to the shrine with nothing there, and between the barrow and the
// standing stones three times, by the second day. Followed into its second day, the hours let go by where the page says
// that nothing more is open. A cleric's life since 28 December (DR-397): the warrior is led to a hard fight at the foot
// of the stair on the first day, and falls in it.
describe('the gold on tazegoze, a cleric of the map', () => {
  it('leads between no two places over and over, and says so where it has nowhere to lead', async () => {
    const r = await GoldRounds.walk({ seed: 'tazegoze', standing: '', calling: 'cleric', origin: 'map', past: 4 }, 160);
    expect([r.stopped, r.rounds, r.breaches, r.lost, r.turned]).toEqual([undefined, [], [], [], []]);
    expect(r.day).toBeGreaterThan(1);
  }, 300000);
});
