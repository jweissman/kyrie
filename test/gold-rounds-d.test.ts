import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';

// The gold over sixteen lives, the second four (test/gold-rounds.test.ts holds the first and why they are apart).
describe('the gold over sixteen lives, the second four', () => {
  it('never goes round between two places, nor stops without a word', async () => {
    expect(await GoldRounds.four(4)).toEqual([]);
  }, 900000);
});
