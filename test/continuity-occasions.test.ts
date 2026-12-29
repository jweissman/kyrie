import { describe, expect, it } from 'bun:test';
import { ContinuityCensus } from '../scripts/continuity-census';

// The occasions the continuity census walks to be engaged in (the riddle, the card table) each engage, and no turn of
// them breaks an invariant. The table's walk had gone on being read after the first place it began by became a village
// with no inn: it never sat down, and nothing said so (OR-13490). On the way it passes a wagoner to be helped, whose
// deed is the company's own record and nothing learned (PL-03: test/small/blue-teaches).
describe('the occasions the continuity census walks', () => {
  it('are each engaged in, and break nothing on the way (OR-13490)', async () => {
    for (const w of ContinuityCensus.occasions) {
      const { breaches, engaged } = await ContinuityCensus.walk(w);
      expect(engaged, `${w.name}: turns engaged`).toBeGreaterThan(0);
      expect(breaches.map(b => `${b.walk} t${b.turn} ${b.invariant}: ${b.what}`)).toEqual([]);
    }
  }, 300000);
});
