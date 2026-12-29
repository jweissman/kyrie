import { describe, expect, it } from 'bun:test';
import { FirstScenes } from './support/first-scenes';

// Every life set out with at once has, on its first scene, a row in the aim's gold or an aim offered to take up
// (OR-13528). The page's own walk drew one that had neither (the night of 28 December): of sixty lives begun so,
// sixteen had none, every one that had come on a wager and no other. A life for each reason that such a life is given.
const lives = { fresh0: 'origin__work', fresh2: 'origin__marked', fresh33: 'origin__wager_go', fresh63: 'origin__gone' };
describe('the first scene of a life set out with at once', () => {
  for (const [seed, aim] of Object.entries(lives)) {
    it(`leads on, or offers its aim: ${aim}`, async () => {
      const first = await FirstScenes.of(seed);
      expect(first.aims).toEqual([aim]);
      expect({ rows: first.rows, led: first.gold.length + first.takes.length })
        .toEqual({ rows: first.rows, led: 1 });
    }, 60_000);
  }
});
