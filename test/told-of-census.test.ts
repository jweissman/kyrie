import { describe, expect, it } from 'bun:test';
import { ToldOfCensus } from '../scripts/census/told-of';
import { Ratchets } from '../scripts/ratchet-ledger';

// Whom a page says is here is somebody a row reaches (DR-500, OR-12667; scripts/census/told-of.ts, which reads every
// kept game of blind play whole). The first steps of one of them, by a gatherer on the road and a green to a taproom
// of seven: nobody is said to be here who has no row, and how many are behind the turn past the four with no name on
// it only falls.
describe('whoever a page says is here', () => {
  it('has a row on a page of it, and those the turn does not name are no more than the count kept', async () => {
    const w = await ToldOfCensus.walk('2026-12-27-returner-v3-2', 24), kept = Ratchets.group('told-of');
    console.log(ToldOfCensus.said(w));
    // The game is still played on the code as it stands, and still tells of people.
    expect(w.naming).toBeGreaterThan(5);
    expect(w.none).toEqual([]);
    expect(w.behind.length > kept.behind! ? w.shown : []).toEqual([]);
  }, 60000);
});
