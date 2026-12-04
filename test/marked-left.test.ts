import { describe, expect, it } from 'bun:test';
import { MarkedLeft } from '../scripts/marked-left';
import kept from '../ratchets.json';

// Marked acts preferred for the four as a general matter (the owner, 1 December): on every resting page of the census
// walks whose four are full, a marked act left under a lens while an unmarked one leads is counted, by the unmarked
// one's reason, and the count only falls. 19 on main before the company's needs were weighed with what is here to be
// done (15 of them a need, "Tend Gesk" for the mage's last twenty turns), 13 after: what is left is the talk had, the
// held aims, and needs beside marked ways the two-ways rule holds back (a column of ways is no choice). 4 once the
// four are read as a page draws them: an aim's journey across the hex with no map carried is on no page, and had
// counted for "Set out for Reedbridge" over the dues-receipt once it was said rather than gold (OR-7112: 14).
describe('marked acts left out of a full four', () => {
  it('fall, over the census walks', async () => {
    const result = await MarkedLeft.measure();
    console.log('marked left out of a full four', result);
    expect(result.breaches).toBeLessThanOrEqual(kept['marked-left.breaches'].value);
  }, 600_000);
});
