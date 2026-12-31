import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { Threads } from '../src/frame/threads';
import { ThreadWalks, type Found } from './support/thread-walks';
import { ThreadCensus } from '../scripts/thread-census';
import { SubtitleCensus } from '../scripts/subtitle-census';

// The Atlas's threads at every turn of the cheap automated players on s4 and of every life creation offers on s0,
// each breach by its kind no more than the ratchet keeps (test/thread-census holds the golden walk and s0's players);
// and the words under every row those walks draw, never its own again (test/thread-census says why).
let found: Found[] = [], words: SubtitleCensus | undefined;
beforeAll(async () => {
  const { census, of } = await SubtitleCensus.along(async () =>
    [...await ThreadCensus.players('s4'), ...await ThreadCensus.walked('lives')]);
  words = census; found = ThreadCensus.distinct(of);
}, 400_000);
afterAll(() => { found = []; words = undefined; });
describe('the Atlas threads across the wider walks', () => {
  it('break no more than the ratchet keeps, on s4\'s players and the lives creation offers on s0', () => {
    // Each player's forty turns and more, but for the pages of a talk or a fight: it judged something (OR-13829).
    expect(ThreadWalks.judged).toBeGreaterThan(60);
    const kept = ThreadCensus.kept(), counts = Threads.counted(found);
    const over = Threads.kinds.filter(k => counts[k] > kept[k]);
    expect(found.filter(f => over.includes(f.kind))
      .map(f => `${f.kind} ${f.walk}#${f.turn} ${f.at}: ${f.row}: ${f.said}`)).toEqual([]);
  });
});
describe('the words under a row across the wider walks', () => {
  it('say its words again no more often than the ratchet keeps', () => {
    expect(words!.rows.size).toBeGreaterThan(100);
    expect(words!.over()).toEqual([]);
  });
});
