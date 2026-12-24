import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';

// The gold's contract over the lives the cold runs of 26 December played and the maturity helper walked (OR-8094,
// OR-9575, OR-10194; the gold's invariants: never gold on a risk its own row says could kill, never a way into a fight
// beyond the company, never round a cycle, never a stop without a word). Each followed by the page's leads alone for
// 160 moves; CI's suite and the night's (about four minutes the two).
// The warrior from the oubliette on talirawe, the impatient presser's life (impatient-presser-v3-3): the way to a
// healer, Laucian down, had been gold on the crossing's enchanted object with Tam going first, and Tam fell (P73-P75);
// the ore bin's frontier said nothing on the page (P107); and with no aim left, the spring's head led nothing and said
// nothing (GoldSaid.quiet).
// A foe's blow worked out as a person's is, more of the adit is beyond her: told there to ask Thamior in the town, she
// is led out to the stair, where Laucian goes along, and to him (test/small/gold-out-to-help).
describe('the gold on talirawe, a warrior from the oubliette', () => {
  it('leads round nowhere, into no risk that could kill, and never stops without a word', async () => {
    const life = { seed: 'talirawe', standing: 'hero', calling: 'warrior', opening: 'oubliette',
      reason: 'wanderer' };
    const r = await GoldRounds.walk(life, 160);
    expect([r.stopped, r.rounds, r.breaches, r.lost, r.turned]).toEqual([undefined, [], [], [], []]);
    expect(r.places.length).toBeGreaterThan(100);
  }, 300000);
});
// The commoner on s7 (OR-9575, entered-1223): the aim followed waiting on the barrow's crown, the two aims held (the
// dead man's map at the fallen stones, her living at Garret's store) had led to each other's places five times running:
// the pause on arriving after each journey counted as a stay, so neither went idle (CompanyRecall;
// test/small/idle-after-wait).
describe('the gold on s7, a commoner', () => {
  it('never leads round between the places of two aims held', async () => {
    const r = await GoldRounds.walk({ seed: 's7', standing: 'commoner', calling: '' }, 160);
    expect([r.stopped, r.rounds, r.breaches, r.lost, r.turned]).toEqual([undefined, [], [], [], []]);
  }, 300000);
});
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
