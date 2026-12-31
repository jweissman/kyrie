import { describe, expect, it } from 'bun:test';
import { Threads } from '../src/frame/threads';
import { ThreadWalks } from './support/thread-walks';
import { ThreadCensus } from '../scripts/thread-census';

// The Atlas's threads at every turn of the warrior's golden walk and of the cheap automated players on s0 (the
// gold-follower, the wanderer and the adversary: ThreadWalks), each breach by its kind no more than the ratchet keeps
// (ratchets.json, which may only fall). The world canary's: a province, kit or
// rule that moves every world can break a thread anywhere. Its fragment is test/small/threads; s4 and the lives
// creation offers are test/thread-census-wide's, the night's.
describe('the Atlas threads across the walks', () => {
  it('refuses to update its ratchets from a partial walk', async () => {
    await expect(ThreadCensus.main(['--only', 'golden', '--write'])).rejects.toThrow('partial thread walk');
    await expect(ThreadCensus.main(['--turns', '1', '--write'])).rejects.toThrow('partial thread walk');
  });
  it('break no more than the ratchet keeps, on the golden walk and the three players on s0', async () => {
    const found = ThreadCensus.distinct([...await ThreadCensus.walked('golden'),
      ...await ThreadCensus.players('s0')]);
    // Each player's forty turns and more, but for the pages of a talk or a fight: it judged something (OR-13829).
    expect(ThreadWalks.judged).toBeGreaterThan(60);
    const kept = ThreadCensus.kept(), counts = Threads.counted(found);
    const over = Threads.kinds.filter(k => counts[k] > kept[k]);
    expect(found.filter(f => over.includes(f.kind))
      .map(f => `${f.kind} ${f.walk}#${f.turn} ${f.at}: ${f.row}: ${f.said}`)).toEqual([]);
  }, 180000);
});
