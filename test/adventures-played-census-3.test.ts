import { beforeAll, describe, expect, it } from 'bun:test';
import { AdventureCensus, type Played } from './support/adventure-census';

// The adventures played census, its shard 3 of 4 (test/support/adventure-census; its ratchet
// test/adventures-played-census.json, read whole by test/small/adventures-played-held). A landholder's life on s0 and
// every fourth province the first town leads to, walked to by its lead and played from its way in to one of its
// endings (minutes): CI's suite and the night's, never the push lane's ten seconds.
describe('every adventure played from its lead (3 of 4)', () => {
  let played: Played[] = [];
  beforeAll(async () => { played = await AdventureCensus.shard(3); }, 3600000);
  it('enters and ends every adventure the census does not name, and still finds each it names as it was', () => {
    expect(played.length).toBeGreaterThan(0);
    expect(AdventureCensus.breaches(played)).toEqual([]);
  });
});
