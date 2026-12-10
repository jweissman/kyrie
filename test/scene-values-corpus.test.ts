import { describe, expect, it } from 'bun:test';
import { SceneValuesCensus } from '../scripts/census/scene-values';

// The corpus's scene scripts lowered with their values and as their Kyr (the differential harness, OR-8360), each
// module parsed both ways and compared fact for fact (OR-8406: a phrase's Give in a talk had counted one thing in
// gifts where its Kyr hands it, in 121 rows of the corpus; OR-8407: a folder's scripts all of values had been placed
// by the first). CI's suite and the night's.
describe('the corpus lowered with its values and as their Kyr', () => {
  it('parses to the same module, fact for fact, in every script the canon reads', () => {
    const d = SceneValuesCensus.differences();
    expect(d.differ).toEqual([]);
    // Every module of the corpus read, or not read by the canon's vocabulary alone (its own kinds of item, a cast's
    // trade) whichever way it is lowered.
    expect(d.same + d.unread).toBeGreaterThan(440);
    expect(d.same).toBeGreaterThan(250);
  }, 120000);
});
