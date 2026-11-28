import { describe, expect, it } from 'bun:test';
import { MercyCensus } from '../scripts/mercy-census';

// The command census (OR-2157): every command the engine offers along the warrior's golden walk, replayed as the
// runner and the page are offered it (every row's id and command, the four's and the rest, openers' rows within, the
// aim's next step), reads as a Mercy expression and prints back unchanged, so a row made from it read again reads the
// same. The walk replayed whole (about twenty seconds): CI's suite and the night's (test/lanes.json); what the walk
// and the cold plays sent is test/small/mercy-commands'.
describe('the commands the engine offers', () => {
  it('each read by Mercy and printed back unchanged', async () => {
    const offered = await MercyCensus.offered();
    expect(offered.length).toBeGreaterThan(500);
    expect(MercyCensus.unread(offered)).toEqual([]);
  }, 240000);
});
