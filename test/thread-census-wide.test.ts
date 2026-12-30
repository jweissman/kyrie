import { describe, expect, it } from 'bun:test';
import { Threads } from '../src/frame/threads';
import { ThreadWalks } from './support/thread-walks';
import { ThreadCensus } from '../scripts/thread-census';

// The Atlas's threads at every turn of the cheap automated players on s4 and of every life creation offers on s0,
// each breach by its kind no more than the ratchet keeps (test/thread-census holds the golden walk and s0's players).
describe('the Atlas threads across the wider walks', () => {
  it('break no more than the ratchet keeps, on s4\'s players and the lives creation offers on s0', async () => {
    const found = ThreadCensus.distinct([...await ThreadCensus.players('s4'), ...await ThreadCensus.walked('lives')]);
    // Each player's forty turns and more, but for the pages of a talk or a fight: it judged something (OR-13829).
    expect(ThreadWalks.judged).toBeGreaterThan(60);
    const kept = ThreadCensus.kept(), counts = Threads.counted(found);
    const over = Threads.kinds.filter(k => counts[k] > kept[k]);
    expect(found.filter(f => over.includes(f.kind))
      .map(f => `${f.kind} ${f.walk}#${f.turn} ${f.at}: ${f.row}: ${f.said}`)).toEqual([]);
  }, 300000);
});
