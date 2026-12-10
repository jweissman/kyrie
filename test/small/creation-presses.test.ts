import { describe, expect, it } from 'bun:test';
import { CreationPresses } from '../../scripts/census/creation-presses';
import kept from '../../ratchets.json';

// The presses creation takes on the reference walk, held by a ratchet that only falls (the owner's playtest, 12
// December, night, OR-8378): nine on 13 December, a tap for how you present, a hold at each of seven consequential
// choices (people, sign, calling, before, trade, perk, name), and the long hold that makes the life.
describe('the presses creation takes', () => {
  it('are no more than the count kept, each step taken by its own press', () => {
    const c = CreationPresses.count();
    expect(c.steps).toEqual(['presenting', 'you', 'sign', 'calling', 'before', 'trade', 'perk', 'name']);
    expect([c.taps, c.holds, c.long]).toEqual([1, 7, 1]);
    const limit = kept['creation.presses'].value, now = CreationPresses.total(c);
    if (now < limit) { console.log(`  creation takes ${now} presses, fewer than ${limit}: run bun scripts/ratchets.ts update`); }
    expect(now).toBeLessThanOrEqual(limit);
  });
});
