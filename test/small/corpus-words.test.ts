import { describe, expect, it } from 'bun:test';
import { CorpusWords } from '../../scripts/corpus-words';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The corpus's words against its budget (OR-9211; the owner, 21 December: half a million words): the whole may only
// fall until it is within the budget, a fall written back (`bun scripts/corpus-words.ts --write`) so that the count
// holds the gain.
describe('the corpus\'s words', () => {
  const kept = Ratchets.group('corpus').words ?? 0, now = CorpusWords.count().words;
  it('gain none until the budget is met', () => {
    expect(now <= Math.max(kept, CorpusWords.budget) ? [] : [`${now} words (kept ${kept})`]).toEqual([]);
  });
  it('keep no count above what is written, where it fell', () => {
    expect(now < kept && kept > CorpusWords.budget ? [`kept ${kept}, now ${now}: --write`] : []).toEqual([]);
  });
});
