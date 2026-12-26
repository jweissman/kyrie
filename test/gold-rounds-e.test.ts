import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';

// The gold over sixteen lives, the last four (test/gold-rounds.test.ts holds the first and why they are apart).
describe('the gold over sixteen lives, the last four', () => {
  it('never goes round between two places, nor stops without a word', async () => {
    expect(await GoldRounds.four(12)).toEqual([]);
  }, 900000);
});
