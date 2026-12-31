import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { Threads } from '../src/frame/threads';
import { ThreadWalks, type Found } from './support/thread-walks';
import { ThreadCensus } from '../scripts/thread-census';
import { SubtitleCensus } from '../scripts/subtitle-census';

// The Atlas's threads at every turn of the warrior's golden walk and of the cheap automated players on s0 (the
// gold-follower, the wanderer and the adversary: ThreadWalks), each breach by its kind no more than the ratchet keeps
// (ratchets.json, which may only fall). The world canary's: a province, kit or
// rule that moves every world can break a thread anywhere. Its fragment is test/small/threads; s4 and the lives
// creation offers are test/thread-census-wide's, the night's.
// And, read on the same walks, the words under a row (the owner, 30 November, night: "We should use subtitles to unpack
// what the action item is, not to mostly repeat its text"): over every row, at its intent and at its title, the words a
// second look says under it and its note beside it never begin with its words or mostly repeat them (RowDepth.repeats).
// The count is kept by the ratchet; it was 51 before RowDepth said what a title says beyond its intent, and is 0. Its
// fragment is test/small/row-depths; test/thread-census-wide reads them on its own walks.
let found: Found[] = [], words: SubtitleCensus | undefined;
beforeAll(async () => {
  const { census, of } = await SubtitleCensus.along(async () =>
    [...await ThreadCensus.walked('golden'), ...await ThreadCensus.players('s0')]);
  words = census; found = ThreadCensus.distinct(of);
}, 300_000);
afterAll(() => { found = []; words = undefined; });
describe('the Atlas threads across the walks', () => {
  it('refuses to update its ratchets from a partial walk', async () => {
    await expect(ThreadCensus.main(['--only', 'golden', '--write'])).rejects.toThrow('partial thread walk');
    await expect(ThreadCensus.main(['--turns', '1', '--write'])).rejects.toThrow('partial thread walk');
  });
  it('break no more than the ratchet keeps, on the golden walk and the three players on s0', () => {
    // Each player's forty turns and more, but for the pages of a talk or a fight: it judged something (OR-13829).
    expect(ThreadWalks.judged).toBeGreaterThan(60);
    const kept = ThreadCensus.kept(), counts = Threads.counted(found);
    const over = Threads.kinds.filter(k => counts[k] > kept[k]);
    expect(found.filter(f => over.includes(f.kind))
      .map(f => `${f.kind} ${f.walk}#${f.turn} ${f.at}: ${f.row}: ${f.said}`)).toEqual([]);
  });
});
describe('the words under a row across the walks', () => {
  it('refuses to update its ratchet from a partial walk', async () => {
    await expect(SubtitleCensus.main(['--only', 'golden', '--write'])).rejects.toThrow('partial subtitle walk');
  });
  it('say its words again no more often than the ratchet keeps', () => {
    expect(words!.rows.size).toBeGreaterThan(100);
    expect(words!.over()).toEqual([]);
  });
});
