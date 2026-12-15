import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';

// The gold over twenty lives, the second ten (test/gold-rounds.test.ts holds the first ten and why they are apart).
describe('the gold over twenty lives, the second ten', () => {
  it('never goes round between two places, nor stops without a word', async () => {
    const found: string[] = [];
    for (let i = 10; i < 20; i++) {
      const r = await GoldRounds.walk(i, 80);
      found.push(...r.rounds.map(x => `${r.life}: ${x}`), ...r.stopped ? [`${r.life}: ${r.stopped}`] : [],
        ...r.breaches.map(x => `${r.life}: ${x}`));
    }
    expect(found).toEqual([]);
  }, 900000);
});
