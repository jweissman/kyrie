import { describe, expect, it } from 'bun:test';
import { QualityWords } from '../../src/presentation/quality-words';

// The six qualities said as the owner's chancery ratings (29 November; OR-2537): the word read from the score, rising
// when it does, an ordinary score the scale's second word.
describe('the qualities said as graded words', () => {
  it('reads each scale from the score: under 10 its first, 10 to 13 its second, 14 to 17 its third, 18 on', () => {
    expect([8, 10, 13, 14, 17, 18].map(s => QualityWords.of('strength', s)))
      .toEqual(['weak', 'robust', 'robust', 'mighty', 'mighty', 'indomitable']);
    expect(QualityWords.of('charisma', 9)).toBe('bland');
    expect(QualityWords.of('dexterity', 16)).toBe('spry');
  });
  it('has four words for each of the six qualities, none said twice', () => {
    const words = Object.values(QualityWords.scales).flat();
    expect(Object.keys(QualityWords.scales).length).toBe(6);
    expect(new Set(words).size).toBe(24);
  });
});
