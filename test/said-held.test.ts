import { describe, expect, it } from 'bun:test';
import { SaidHeld } from '../scripts/census/said-held';
import { Ratchets } from '../scripts/ratchet-ledger';

// What the first village's words say that nothing in its world holds (OR-13583), by whom it is said of, each count only
// falling; a fall is written back (`bun scripts/census/said-held.ts --write`). The village's own are the small spec's.
describe('what is said and not held', () => {
  it('gains nothing, of the company, of anybody there, or of whoever says it', () => {
    const kept = Ratchets.group('said-held'), now = SaidHeld.counts();
    expect(SaidHeld.abouts.filter(a => now[a] > kept[a]!).map(a => `${a}: ${now[a]} (was ${kept[a]!})`)).toEqual([]);
  });
});
