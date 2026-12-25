import { describe, expect, it } from 'bun:test';
import { SceneValuesCensus } from '../scripts/census/scene-values';

// The corpus's scene scripts lowered with their values and as their Kyr (the differential harness, OR-8360), each
// module parsed both ways and compared fact for fact (OR-8406: a phrase's Give in a talk had counted one thing in
// gifts where its Kyr hands it, in 121 rows of the corpus; OR-8407: a folder's scripts all of values had been placed
// by the first), and what each folder declares read alone as its lowering declares it (OR-8411). A quarter of the
// folders a file, 1 of 4, for CI's shards to spread (OR-8412).
describe('the corpus lowered with its values and as their Kyr, part 1 of 4', () => {
  it('parses to the same module, fact for fact, and declares the same, in every script the canon reads', () => {
    const d = SceneValuesCensus.differences(0, 4);
    expect(d.differ).toEqual([]);
    expect(d.declared).toEqual([]);
    // Every module of its part read, or not read by the canon's vocabulary alone (its own kinds of item, a cast's
    // trade) whichever way it is lowered: twelve of the corpus, dealt to its parts by the folders' names.
    expect(d.same + d.unread).toBeGreaterThan(60);
    expect(d.unread).toBeLessThanOrEqual(2);
  }, 120000);
});
