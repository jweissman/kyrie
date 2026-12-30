import { describe, expect, it } from 'bun:test';
import catalog from '../../data/catalog/conditions.json';

// A cleric's Comprehend Languages lasts by its caster's level, and its first line promised an hour: eleven minutes
// later the old letters were strange again (OR-13627).
describe('what a condition says as it begins', () => {
  it('names no length of time, which the spell that lays it decides', () => {
    const timed = Object.entries(catalog.conditions as Record<string, { begins?: string }>)
      .filter(([, c]) => /\b(hours?|minutes?|rounds)\b/i.test(c.begins ?? '')).map(([id]) => id);
    expect(timed).toEqual([]);
  });
});
